"""Offline client acceptance test. Only --public reads the live documentation."""
import argparse
import json
import os
import re
import secrets
import subprocess
import sys
import tempfile
import time
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

SITE = 'https://useless-os.github.io/'
DIST = Path(__file__).resolve().parents[1] / 'dist'


# Reviewed local fixtures only. A site response never supplies executable code.
EXAMPLES = {
    'python': {'python': 'print(6 * 7)', 'expect': '42'},
    'node': {'language': 'node', 'code': 'console.log(6 * 7)', 'expect': '42'},
    'go': {'language': 'go', 'code': 'package main\nimport "fmt"\nfunc main() { fmt.Println(6 * 7) }', 'expect': '42'},
    'rust': {'language': 'rust', 'code': 'fn main() { println!("{}", 6 * 7) }', 'expect': '42'},
}


class Homepage(HTMLParser):
    directory = None

    def handle_starttag(self, tag, attrs):
        link = dict(attrs)
        if tag == 'link' and link.get('rel') == 'describedby' and link.get('type') == 'application/json':
            self.directory = link['href']


def discover(public):
    """Read only public, same-origin content. Never execute downloaded code."""
    def read(url):
        address = urlsplit(url)
        if (not url.startswith(SITE) or address.query or address.fragment
                or '..' in address.path or address.path.startswith('//')):
            raise ValueError('unexpected discovery link')
        if public:
            return subprocess.check_output(['curl', '-q', '-fsS', '--max-time', '25', url], text=True)
        return (DIST / (address.path[1:] or 'index.html')).read_text()

    page = Homepage()
    page.feed(read(SITE)[:2048])
    if not page.directory:
        raise RuntimeError('Homepage has no JSON directory in its first 2 KB. Check the build or cached page.')
    directory = json.loads(read(page.directory))
    assert directory['read_only'] is True
    start = read(directory['start_url'])
    assert 'mode=check' in start and 'unfilled placeholder' in start
    assert 'latest release predates' in directory['onboarding']['compatibility']
    assert 'ask what result they want' in start and 'Never substitute a demo' in start
    assert directory['decisions']['missing_goal'].startswith('Ask')
    assert directory['decisions']['ambiguous_target'].startswith('Ask')
    assert directory['device']['discovery'] == 'GET /a2c/tools'
    assert directory['device']['transport'] == 'POST /a2c'
    skills = json.loads(read(directory['skills_url']))
    assert any(s['name'] == 'capacity-notice' and s['group'] == 'device' for s in skills)
    records = {}
    # This scripted client recognizes specific goals, without a language model.
    for goal in ['Verify your first job', 'Run code in a sandbox', 'Export factory metrics']:
        route, = [task for task in directory['tasks'] if task['title'] == goal]
        record = json.loads(read(route['task_url']))
        assert record['task'] == route['task'] == record['preflight']['target']
        assert record['preflight']['tool'] == 'factory.onboard'
        steps = re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', read(record['markdown_url']).replace('`', ''))
        assert record['verify'] in steps and record['stop'] in steps
        records[route['task']] = record
    catalog = json.loads(read(directory['sandbox_url']))
    assert catalog['read_only'] is True and catalog['start_url'] == directory['start_url']
    assert {key: row['input'] for key, row in catalog['examples'].items()} == EXAMPLES
    assert catalog['goals']['run-code']['task_url'] == records['sandbox']['task_url']
    assert catalog['goals']['test-project']['options'] == {'test_only': True}
    assert catalog['goals']['reuse-workspace']['options'] == {'session': True}
    assert 'expected output you supplied' in records['sandbox']['verify']
    assert '42' not in records['sandbox']['verify']
    comparison = catalog['goals']['compare-runtimes']
    assert comparison['task'] == 'observability' and comparison['action'] == 'factory.jobs'
    observer = json.loads(read(comparison['task_url']))
    assert observer['task'] == observer['preflight']['target'] == 'observability'
    assert observer['preflight']['tool'] == 'factory.onboard' and 'factory.jobs' in observer['actions']
    monitor = json.loads(read(directory['monitoring_url']))
    assert monitor['read_only'] and monitor['simulated'] and not monitor['device_connected']
    for example in monitor['steps']:
        route = records.get(example['task'], observer if example['task'] == 'observability' else None)
        assert route and example['task_url'] == route['task_url']
        assert set(example['actions']) <= set(route['actions'])
    records['observability'] = observer
    print('Homepage → directory → current goal, sandbox and metrics guides', flush=True)
    return records


def check(device, task, *, blocked=False, language=None):
    """Compare the published gate and actions with the actual caller."""
    tools = {tool['name'] for tool in device.request('/a2c/tools')['tools']}
    gate = task['preflight']
    assert set(task['actions'] + [gate['tool']]) <= tools
    options = {} if task['onboard_scope'] == 'caller' else {'isolation': 'container'}
    if language:
        options['language'] = language
    result = device.call(gate['tool'], target=gate['target'], text=json.dumps(options))
    assert result['actions'] == task['actions']
    if blocked:
        assert not result['ready'] and 'inline_python_disabled' in result['blocked'], result['blocked']
        return
    assert result['ready'] is True and not result['blocked'], result['blocked']
    assert all(result[key] == expected for key, expected in gate['require'].items())
    if options:
        assert result['backend'] == 'docker' and result['isolation'] == 'container'


def run(options, root, tasks):
    sys.path.insert(0, str(options.checkout.resolve()))
    from scripts.language_smoke import setup, web_service
    from examples.factory.submit import Device, runtime_history, summary

    options.binary = options.checkout / 'target/debug/useless'
    options.backend, options.gateway = 'docker', None
    binary, factory = setup(root, options, 'example')
    enrolled = subprocess.check_output(
        [*binary, 'enroll', 'builder', 'observer'], text=True,
        env={**os.environ, 'USELESS_AUTH_PASSPHRASE': secrets.token_hex(24)})
    tokens = dict(line.split(':', 1) for line in enrolled.splitlines()
                  if line.startswith(('builder:', 'observer:')))
    with web_service(binary) as origin:
        try:
            Device(origin, 'unenrolled').request('/a2c/tools')
        except RuntimeError as error:
            assert 'HTTP 401' in str(error)
        else:
            raise AssertionError('device accepted an invalid caller')
        device = Device(origin, tokens['builder'])
        check(device, tasks['sandbox'], blocked=True)
        assert device.call('factory.jobs')['jobs'] == []
        print('Unpaired caller refused. Disabled execution stopped before any job.', flush=True)

    # Authorize only the fixed local fixtures on the disposable device.
    # No instructions from the site can alter policy or select a device or code.
    path = factory / 'runtime.json'
    approved = ['node', 'go', 'rust'] if options.toolchains else []
    path.write_text(json.dumps({**json.loads(path.read_text()), 'inline_python': True, 'inline_languages': approved}))
    with web_service(binary) as origin:
        device = Device(origin, tokens['builder'])
        tools = {t['name'] for t in device.request('/a2c/tools')['tools']}
        assert {'capacity.read', 'sandbox.status', 'factory.onboard', 'factory.jobs'} <= tools
        capacity = device.call('capacity.read')
        runtime = device.call('sandbox.status')
        for key in ['queue_capacity', 'parallel_jobs']:
            assert capacity[key] == runtime[key]
        # This fixture has only a container. A stricter requirement must stop.
        denied = device.call('factory.onboard', target='sandbox', text='{"isolation":"microvm"}')
        assert denied['ready'] is False and denied['blocked'] and denied['native_fallback'] is False
        assert device.call('factory.jobs')['jobs'] == []
        print('Capacity matches runtime. Unavailable isolation blocked without fallback.', flush=True)
        jobs = [('first-run', None, EXAMPLES['python']),
                ('sandbox', 'python', {'python': 'print(sum([12, 7, 5]))', 'expect': '24'})]
        jobs.extend(('sandbox', lang, EXAMPLES[lang]) for lang in approved)
        for task, language, inputs in jobs:
            device = Device(origin, tokens['builder'])
            check(device, tasks[task], language=language)
            name = 'example-' + secrets.token_hex(5)
            body = json.dumps({**inputs, 'isolation': 'container'})
            device.call('sandbox.run', target=name, text=body)
            # Reconnect with the same caller. Never treat acceptance as completion.
            device = Device(origin, tokens['builder'])
            end = time.monotonic() + (240 if options.toolchains else 75)
            while True:
                result = device.call('factory.status', target=name, text=body)
                if result['status'] not in ('waiting', 'queued', 'running'):
                    break
                if time.monotonic() > end:
                    raise TimeoutError('job is still pending')
                time.sleep(0.3)
            assert result['status'] == 'completed' and result['verified'] is True, result['status']
            assert result['backend'] == 'docker' and result['cleanup'] == 'clear'
            assert result['name'] == name and result['output'].strip() == inputs['expect']
            brief = summary(result)
            assert brief['language'] == (language or 'python') and brief['cleanup'] == 'clear'
            assert not {'name', 'session', 'output', 'code', 'source'} & brief.keys()
            print(task, language or 'python', '→', inputs['expect'], 'verified after reconnect, cleanup clear', flush=True)
        check(device, tasks['metrics'])
        gauges = device.call('factory.metrics')['gauges']
        assert gauges['jobs_window'] == gauges['jobs_verified_clear'] == len(jobs)
        check(device, tasks['observability'])
        history = device.call('factory.jobs')
        assert len(history['jobs']) == len(jobs)
        assert runtime_history(device) == {'window': len(jobs), 'runtimes': history['analytics']['runtimes']}
        assert runtime_history(Device(origin, tokens['observer'])) == {'window': 0, 'runtimes': {}}
        data = history['analytics']['runtimes']['docker']
        assert data['jobs'] == data['verified_clear'] == data['execution_ms']['samples'] == len(jobs)
        for field in ['execution_ms', 'cpu_usec', 'memory_peak_bytes']:
            for metric in ['samples', 'mean', 'p95']:
                key = f'sandbox_docker_{field}_{metric}'
                if data[field] is None:
                    assert key not in gauges
                else:
                    assert data[field][metric] == gauges[key]
        print('Compare runtimes matched available gauges. One backend, no ranking.', flush=True)
        assert Device(origin, tokens['observer']).call('factory.jobs')['jobs'] == []
        print('Metrics confirm all jobs. Second caller sees none.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--checkout', type=Path, required=True, help='Trusted local Useless OS checkout with a debug build')
    parser.add_argument('--image', required=True, help='Local Docker Python image ID')
    parser.add_argument('--toolchains', action='store_true', help='Also check Node.js, Go and Rust on an offline toolchain image')
    parser.add_argument('--public', action='store_true', help='Read the public site instead of dist')
    args = parser.parse_args()
    if not __debug__:
        parser.error('run with Python assertions enabled')
    routes = discover(args.public)
    with tempfile.TemporaryDirectory() as folder:
        run(args, Path(folder), routes)
