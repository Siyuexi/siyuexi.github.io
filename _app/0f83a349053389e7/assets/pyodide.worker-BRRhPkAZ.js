(function(){function e(e){return e instanceof Error?e.message:String(e)}let t=`/presmium`,n=typeof WebAssembly.Suspending==`function`,r;async function i(e){let{loadPyodide:n}=await import(
/* @vite-ignore */
`${e}pyodide.mjs`),r=await n({indexURL:e});return r.runPython(`# The Python runner of Presmium (docs/architecture.md 4.6), published by the kernel as
# \`@lincyaw/kernel/runner.py\` and shared by the plugins that run Python: the execution plugin
# loads it into Pyodide in the browser and runs it with the local python3 at compile time, the
# local environment plugin runs it in the container. The kernel itself never reads it.
#
# A run gives the parameters as variables (read back by \`_pm_arg\`: literals keep their type), the
# request's stdin to the program and its files in the working directory. Its result is JSON: the
# text streams \`stdout\` and \`stderr\`, the exit code, and the rich outputs in nbformat form
# (\`outputs\`: the streams in order, what \`display()\` shows, matplotlib figures, the value of a
# last expression as Jupyter shows it, the error), docs/ir.md 5.6.
#
# Without a session every run gets fresh globals, and what it changes in the interpreter is undone
# afterwards (_PmIsolation), so one run in the browser's long-lived interpreter cannot affect the
# next. The runs of one session share their globals and working directory until \`_pm_end\`.
#
# At compile time the process reads its input from \`.presmium/request.json\` in the run directory,
# its working directory, and writes the result of run i to \`.presmium/result-<i>.json\` there
# (\`_pm_main\`): no standard input or extra file descriptor, which a process sandbox does not pass on.
import ast
import base64
import builtins
import contextlib
import importlib.util
import io
import json
import linecache
import os
import shutil
import sys
import tempfile
import traceback
import types

_PM_FILE = '<presmium>'
# Session name -> {'scope': the globals, 'dir': the working directory}.
_PM_SESSIONS = {}
# The outputs of the run under way, which display() and plt.show() add to.
_PM_CURRENT = None


class _PmStop(BaseException):
    """Raised by the tracer when the event limit is reached."""


class _PmOutputs:
    """The outputs of one run in order (nbformat), with the text streams also kept apart."""

    def __init__(self):
        self.items = []
        self.text = {'stdout': [], 'stderr': []}

    def stream(self, name, text):
        if not text:
            return
        self.text[name].append(text)
        last = self.items[-1] if self.items else None
        if last is not None and last['output_type'] == 'stream' and last['name'] == name:
            last['text'] += text
        else:
            self.items.append({'output_type': 'stream', 'name': name, 'text': text})

    def display(self, data, kind='display_data'):
        self.items.append({'output_type': kind, 'data': data, 'metadata': {}})

    def error(self, etype, value, tb):
        text = ''.join(traceback.format_exception(etype, value, tb))
        self.text['stderr'].append(text)
        self.items.append({'output_type': 'error', 'ename': etype.__name__, 'evalue': str(value), 'traceback': text.rstrip('\\n').split('\\n')})


class _PmStream(io.TextIOBase):
    """sys.stdout or sys.stderr of a run: what the program writes becomes a stream output."""

    def __init__(self, outputs, name):
        super().__init__()
        self._outputs = outputs
        self._name = name

    @property
    def encoding(self):
        return 'utf-8'

    def writable(self):
        return True

    def write(self, text):
        self._outputs.stream(self._name, str(text))
        return len(text)


_PM_REPRS = [
    ('text/html', '_repr_html_'),
    ('text/markdown', '_repr_markdown_'),
    ('text/latex', '_repr_latex_'),
    ('image/svg+xml', '_repr_svg_'),
    ('image/png', '_repr_png_'),
    ('image/jpeg', '_repr_jpeg_'),
    ('application/json', '_repr_json_'),
]


def _pm_value(value):
    """A MIME value as JSON holds it: binary data in base64."""
    if isinstance(value, (bytes, bytearray)):
        return base64.b64encode(value).decode('ascii')
    return value


def _pm_bundle(obj):
    """The MIME bundle of an object, as Jupyter builds it from its \`_repr_*_\` methods; always with text/plain."""
    data = {}
    if not isinstance(obj, type):
        method = getattr(obj, '_repr_mimebundle_', None)
        if callable(method):
            try:
                found = method()
                if isinstance(found, tuple):
                    found = found[0]
                if isinstance(found, dict):
                    data.update({mime: _pm_value(value) for mime, value in found.items()})
            except Exception:
                pass
        for mime, name in _PM_REPRS:
            method = getattr(obj, name, None)
            if mime in data or not callable(method):
                continue
            try:
                value = method()
            except Exception:
                continue
            if isinstance(value, tuple):
                value = value[0]
            if value is not None:
                data[mime] = _pm_value(value)
    data.setdefault('text/plain', repr(obj))
    return data


def display(*objs, raw=False, **_options):
    """Shows objects as rich outputs (Jupyter's \`display\`); \`raw=True\` takes MIME bundles."""
    for obj in objs:
        data = dict(obj) if raw and isinstance(obj, dict) else _pm_bundle(obj)
        if _PM_CURRENT is not None:
            _PM_CURRENT.display({mime: _pm_value(value) for mime, value in data.items()})
        else:
            print(data.get('text/plain', ''))


class _PmDisplayObject:
    """The display objects of IPython.display that the runner provides: data of one MIME type."""
    mime = 'text/plain'
    binary = False

    def __init__(self, data=None, url=None, filename=None, **_options):
        if filename is not None:
            with open(filename, 'rb' if self.binary else 'r') as f:
                data = f.read()
        self.data = data
        self.url = url

    def _repr_mimebundle_(self, include=None, exclude=None):
        return {self.mime: _pm_value(self.data), 'text/plain': '<%s object>' % type(self).__name__}


class _PmMarkdown(_PmDisplayObject):
    mime = 'text/markdown'


class _PmHTML(_PmDisplayObject):
    mime = 'text/html'


class _PmLatex(_PmDisplayObject):
    mime = 'text/latex'


class _PmSVG(_PmDisplayObject):
    mime = 'image/svg+xml'


class _PmJSON(_PmDisplayObject):
    mime = 'application/json'


class _PmImage(_PmDisplayObject):
    binary = True

    def __init__(self, data=None, url=None, filename=None, format=None, **options):
        super().__init__(data, url, filename, **options)
        kind = (format or os.path.splitext(filename or '')[1].lstrip('.') or 'png').lower()
        self.mime = {'jpg': 'image/jpeg', 'jpeg': 'image/jpeg', 'gif': 'image/gif', 'svg': 'image/svg+xml'}.get(kind, 'image/png')
        if self.mime == 'image/svg+xml' and isinstance(self.data, (bytes, bytearray)):
            self.data = self.data.decode('utf-8')


def _pm_figures():
    """The open matplotlib figures as PNG outputs, then closed (plt.show(), and the end of a run)."""
    plt = sys.modules.get('matplotlib.pyplot')
    if plt is None or _PM_CURRENT is None:
        return
    for number in plt.get_fignums():
        figure = plt.figure(number)
        data = io.BytesIO()
        figure.savefig(data, format='png', bbox_inches='tight')
        _PM_CURRENT.display({'image/png': base64.b64encode(data.getvalue()).decode('ascii'), 'text/plain': repr(figure)})
    plt.close('all')


class _PmModules:
    """
    The modules the runner provides, made when the code imports them, the same in the browser and
    at compile time (an installed IPython is not used): \`IPython\` and \`IPython.display\` with
    \`display\` and its display objects, for an IPython without a shell; \`_presmium_matplotlib\`,
    the matplotlib backend of the runs, which draws with Agg and shows the figures as outputs on
    plt.show() and at the end of a run, like Jupyter's inline backend.
    """

    @classmethod
    def find_spec(cls, name, _path=None, _target=None):
        if name in ('IPython', 'IPython.display', '_presmium_matplotlib'):
            return importlib.util.spec_from_loader(name, cls, is_package=name == 'IPython')
        return None

    @staticmethod
    def create_module(_spec):
        return None

    @staticmethod
    def exec_module(module):
        if module.__name__ == '_presmium_matplotlib':
            from matplotlib.backends.backend_agg import FigureCanvasAgg
            module.FigureCanvas = FigureCanvasAgg
            module.show = lambda *_args, **_kwargs: _pm_figures()
        elif module.__name__ == 'IPython':
            module.get_ipython = lambda: None
            # Newer than the versions whose shell matplotlib adjusts.
            module.version_info = (8, 24, 0, '')
        else:
            for name, value in [('display', display), ('Markdown', _PmMarkdown), ('HTML', _PmHTML), ('Latex', _PmLatex),
                                ('SVG', _PmSVG), ('JSON', _PmJSON), ('Image', _PmImage)]:
                setattr(module, name, value)


if _PmModules not in sys.meta_path:
    sys.meta_path.insert(0, _PmModules)


class _PmIsolation:
    """
    The working directory of a run and what it changes in the interpreter. Without a session the
    run gets a fresh directory (\`dir\`, or a new temporary one, removed afterwards) and the state it
    may change is restored; in a session the directory and the state persist.
    """

    def __init__(self, dir=None, session=None):
        self.given = dir
        self.session = session

    def __enter__(self):
        self.limit = sys.getrecursionlimit()
        self.path = list(sys.path)
        self.modules = set(sys.modules)
        self.builtins = dict(builtins.__dict__)
        self.stdin = sys.stdin
        self.cwd = os.getcwd()
        self.backend = os.environ.get('MPLBACKEND')
        if self.given is not None:
            self.dir = self.given
        elif self.session is not None:
            self.dir = self.session['dir']
        else:
            self.dir = tempfile.mkdtemp(prefix='presmium-run-')
        os.chdir(self.dir)
        os.environ['MPLBACKEND'] = 'module://_presmium_matplotlib'
        return self

    def __exit__(self, *_exc):
        sys.setrecursionlimit(self.limit)
        os.chdir(self.cwd)
        sys.stdin = self.stdin
        if self.backend is None:
            os.environ.pop('MPLBACKEND', None)
        else:
            os.environ['MPLBACKEND'] = self.backend
        if self.session is not None:
            return False
        if self.given is None:
            shutil.rmtree(self.dir, ignore_errors=True)
        sys.path[:] = self.path
        for name in set(sys.modules) - self.modules:
            del sys.modules[name]
        for name in set(builtins.__dict__) - set(self.builtins):
            del builtins.__dict__[name]
        builtins.__dict__.update(self.builtins)
        return False


def _pm_arg(raw):
    """
    A parameter as the program gets it (\`RunRequest.args\` are strings, docs/architecture.md 4.6): a
    Python literal (\`10\`, \`0.5\`, \`'hi'\`, \`[1, 2]\`, \`False\`), else JSON (\`true\`, \`false\`, \`null\`, a
    mapping written as JSON), else the string itself. The Jupyter environments read parameters back
    with the same rule (addon-exec-jupyter's \`argumentsCode\`).
    """
    try:
        return ast.literal_eval(raw)
    except (ValueError, SyntaxError, TypeError, MemoryError, RecursionError):
        pass
    try:
        return json.loads(raw)
    except (ValueError, TypeError, RecursionError):
        return raw


def _pm_prepare(code, args_json, stdin, files_json, scope):
    for path, content in json.loads(files_json).items():
        folder = os.path.dirname(path)
        if folder:
            os.makedirs(folder, exist_ok=True)
        with open(path, 'w') as f:
            f.write(content)
    sys.stdin = io.StringIO(stdin)
    linecache.cache[_PM_FILE] = (len(code), None, code.splitlines(True), _PM_FILE)
    scope.setdefault('__name__', '__main__')
    scope.setdefault('display', display)
    for name, raw in json.loads(args_json).items():
        scope[name] = _pm_arg(raw)
    return compile(code, _PM_FILE, 'exec')


def _pm_split(code, flags=0):
    """
    The code as Jupyter runs it (docs/ir.md 5.6): its statements, and apart the last one when it is
    an expression, whose value is the run's \`execute_result\` (\`_pm_result\`); \`(program, None)\`
    without one, or when a \`;\` ends the code, which hides the value as in Jupyter.
    """
    tree = ast.parse(code, _PM_FILE)
    if not tree.body or not isinstance(tree.body[-1], ast.Expr) or code.rstrip().endswith(';'):
        return compile(tree, _PM_FILE, 'exec', flags=flags), None
    last = ast.Expression(tree.body.pop().value)
    return compile(tree, _PM_FILE, 'exec', flags=flags), compile(last, _PM_FILE, 'eval', flags=flags)


def _pm_result(outputs, value):
    """The value of the last expression as an \`execute_result\`, with the MIME bundle \`display\` shows; None shows nothing."""
    if value is not None:
        outputs.display({mime: _pm_value(item) for mime, item in _pm_bundle(value).items()}, 'execute_result')


def _pm_user_traceback():
    """The current exception, its traceback starting at the user's code."""
    etype, value, tb = sys.exc_info()
    while tb is not None and tb.tb_frame.f_code.co_filename != _PM_FILE:
        tb = tb.tb_next
    return etype, value, tb


def _pm_session(name, dir=None):
    """A session's state; its working directory is \`dir\` when given (the run directory), else one of its own."""
    if name not in _PM_SESSIONS:
        own = dir is None
        _PM_SESSIONS[name] = {'scope': {}, 'dir': tempfile.mkdtemp(prefix='presmium-session-') if own else dir, 'own': own}
    return _PM_SESSIONS[name]


def _pm_end(name):
    """Drops a session: its globals and the working directory it made."""
    session = _PM_SESSIONS.pop(name, None)
    if session is not None and session['own']:
        shutil.rmtree(session['dir'], ignore_errors=True)


def _pm_run(code, args_json, stdin, files_json, _max_events, session_name=None, dir=None):
    global _PM_CURRENT
    outputs = _PmOutputs()
    exit_code = 0
    session = _pm_session(session_name, dir) if session_name else None
    scope = session['scope'] if session is not None else {}
    _PM_CURRENT = outputs
    try:
        with _PmIsolation(dir, session), contextlib.redirect_stdout(_PmStream(outputs, 'stdout')), contextlib.redirect_stderr(_PmStream(outputs, 'stderr')):
            try:
                _pm_prepare(code, args_json, stdin, files_json, scope)
                program, last = _pm_split(code)
                exec(program, scope)
                if last is not None:
                    _pm_result(outputs, eval(last, scope))
                _pm_figures()
            except SystemExit as e:
                exit_code = e.code if isinstance(e.code, int) else (0 if e.code is None else 1)
            except BaseException:
                outputs.error(*_pm_user_traceback())
                exit_code = 1
    finally:
        _PM_CURRENT = None
    return json.dumps({'stdout': ''.join(outputs.text['stdout']), 'stderr': ''.join(outputs.text['stderr']), 'exitCode': exit_code, 'outputs': outputs.items})


def _pm_trace(code, args_json, stdin, files_json, max_events, _session_name=None):
    """Runs the code once, recording each executed line of it with the output accumulated after the line ran."""
    out = io.StringIO()
    events = []
    truncated = False

    def tracer(frame, event, _arg):
        nonlocal truncated
        if frame.f_code.co_filename != _PM_FILE:
            return None
        if event == 'line':
            if events:
                events[-1]['output'] = out.getvalue()
            if len(events) >= max_events:
                truncated = True
                raise _PmStop()
            events.append({'line': frame.f_lineno, 'output': ''})
        return tracer

    with _PmIsolation(), contextlib.redirect_stdout(out), contextlib.redirect_stderr(out):
        try:
            scope = {}
            program = _pm_prepare(code, args_json, stdin, files_json, scope)
            sys.settrace(tracer)
            exec(program, scope)
        except (_PmStop, SystemExit):
            pass
        except BaseException:
            out.write(''.join(traceback.format_exception(*_pm_user_traceback())))
        finally:
            sys.settrace(None)
    if events:
        events[-1]['output'] = out.getvalue()
    return json.dumps({'events': events, 'truncated': truncated, 'output': out.getvalue()})


def _pm_main():
    """
    A compile-time process: runs the requests of \`.presmium/request.json\` in order in the run
    directory, its working directory (one session when the request names one), and writes the
    result of each as soon as it is known, so a run stopped at its timeout keeps the earlier ones.
    """
    here = os.getcwd()
    channel = os.path.join(here, '.presmium')
    with open(os.path.join(channel, 'request.json'), encoding='utf-8') as f:
        request = json.load(f)
    # E.g. the workspace in a container, whose modules stay importable.
    for path in reversed(request.get('path') or []):
        sys.path.insert(1, path)
    session = request.get('session')
    for i, run in enumerate(request['runs']):
        result = _pm_run(run['code'], json.dumps(run.get('args') or {}), run.get('stdin') or '', json.dumps(run.get('files') or {}), 0, session, here)
        partial = os.path.join(channel, 'result-%d.part' % i)
        with open(partial, 'w', encoding='utf-8') as f:
            f.write(result)
        os.replace(partial, os.path.join(channel, 'result-%d.json' % i))
`),r.runPython(`# Top-level \`await\` for Python in the browser: the asynchronous form of the WebGPU bridge
# (\`await presmium_gpu.run(...)\`) and other awaitables Pyodide gives (\`pyodide.http\`).
# Loaded into the Pyodide worker after the shared runner (@lincyaw/kernel/runner.py), whose
# helpers it uses: \`_pm_run_await\` runs code as \`_pm_run\` does, with the same outputs (the value of a
# last expression too), session and isolation, but compiled to allow \`await\` at its top level, and
# the worker awaits it.
import ast as _pm_ast
import inspect as _pm_inspect

_PM_AWAIT = _pm_ast.PyCF_ALLOW_TOP_LEVEL_AWAIT


def _pm_awaits(code):
    """Whether the code awaits at its top level: it compiles only when that is allowed."""
    try:
        compile(code, _PM_FILE, 'exec')
        return False
    except SyntaxError:
        pass
    try:
        return bool(compile(code, _PM_FILE, 'exec', flags=_PM_AWAIT).co_flags & _pm_inspect.CO_COROUTINE)
    except SyntaxError:
        return False


async def _pm_evaluate(code, scope):
    """Runs compiled code; awaits it when it awaits at its top level."""
    value = eval(code, scope)
    return await value if code.co_flags & _pm_inspect.CO_COROUTINE else value


async def _pm_run_await(code, args_json, stdin, files_json, _max_events, session_name=None):
    global _PM_CURRENT
    outputs = _PmOutputs()
    exit_code = 0
    session = _pm_session(session_name) if session_name else None
    scope = session['scope'] if session is not None else {}
    _PM_CURRENT = outputs
    try:
        with _PmIsolation(None, session), contextlib.redirect_stdout(_PmStream(outputs, 'stdout')), contextlib.redirect_stderr(_PmStream(outputs, 'stderr')):
            try:
                # The arguments, stdin and files as the runner gives them; then the code, with await.
                _pm_prepare('', args_json, stdin, files_json, scope)
                linecache.cache[_PM_FILE] = (len(code), None, code.splitlines(True), _PM_FILE)
                program, last = _pm_split(code, _PM_AWAIT)
                await _pm_evaluate(program, scope)
                if last is not None:
                    _pm_result(outputs, await _pm_evaluate(last, scope))
                _pm_figures()
            except SystemExit as e:
                exit_code = e.code if isinstance(e.code, int) else (0 if e.code is None else 1)
            except BaseException:
                outputs.error(*_pm_user_traceback())
                exit_code = 1
    finally:
        _PM_CURRENT = None
    return json.dumps({'stdout': ''.join(outputs.text['stdout']), 'stderr': ''.join(outputs.text['stderr']), 'exitCode': exit_code, 'outputs': outputs.items})
`),r.FS.mkdirTree(t),r.FS.writeFile(`${t}/presmium_gpu.py`,`"""
WebGPU from Python in the browser. The Pyodide worker of the execution plugin makes this
module importable: it runs a WGSL compute shader with \`navigator.gpu\`, through Pyodide's bridge
to JavaScript, as the WebGPU plugin runs \`{run-panel} wgsl\`: buffers by the names of the shader's
variables (a list of numbers, or a dict with \`data\`, \`size\`, \`fill\`, \`type\`, \`read\`), \`dispatch\`,
\`entry\`, \`repeat\` and \`features\`.

    import presmium_gpu as gpu
    result = await gpu.run(SHADER, buffers={'a': [1, 2], 'b': [3, 4], 'out': {'size': 2}})
    result['out']    # [4.0, 6.0], the buffers read back (those the shader may write)
    print(result)    # each buffer, the median time of a dispatch and the adapter

\`await\` works at the top of a code block. Where the browser has JavaScript Promise Integration
(JSPI), \`gpu.run_sync(...)\` does the same without \`await\` (\`gpu.can_run_sync()\` says whether it
can). A shader that cannot run here (no WebGPU, no adapter, a missing feature or limit, a lost
device) raises \`GPUUnavailable\`; one WebGPU rejects, \`GPUError\`. The run has the scale limits of
\`{run-panel} wgsl\` (the WebGPU plugin's \`LIMITS\`): all buffers together at most 128 MiB, and
\`repeat\` at most 1000; buffers, \`dispatch\` or \`repeat\` beyond them or of the wrong shape raise
\`ValueError\` before the GPU is asked for.
"""
import re

import js
import pyodide.ffi
from pyodide.ffi import JsException, can_run_sync, create_once_callable, to_js
from pyodide.ffi import run_sync as _run_sync

__all__ = ['GPUError', 'GPUUnavailable', 'Result', 'can_run_sync', 'run', 'run_sync']

_ARRAYS = {'f32': 'Float32Array', 'i32': 'Int32Array', 'u32': 'Uint32Array'}
# Values shown at each end of a long buffer.
_ENDS = 4
# The scale limits of a run, as the WebGPU plugin's \`LIMITS\` (src/domain/config.ts there).
_MAX_BYTES = 128 * 1024 * 1024
_MAX_REPEAT = 1000
_DECLARATION = re.compile(r'((?:@\\s*\\w+\\s*(?:\\([^)]*\\))?\\s*)+)var\\s*<\\s*(storage|uniform)\\s*(?:,\\s*(read_write|read))?\\s*>\\s*([A-Za-z_]\\w*)\\s*:\\s*([^;]+);')
_SHORTHAND = {'f': 'f32', 'i': 'i32', 'u': 'u32', 'h': 'f16'}


class GPUUnavailable(RuntimeError):
    """The shader cannot run in this browser: no WebGPU, no adapter, a missing feature or limit, a lost device."""


class GPUError(RuntimeError):
    """WebGPU rejected the shader or the buffers."""


def _js(value):
    return to_js(value, dict_converter=js.Object.fromEntries)


def _absent(value):
    """JavaScript's \`null\` or \`undefined\` (Pyodide gives \`null\` as \`jsnull\`)."""
    return value is None or value is getattr(pyodide.ffi, 'jsnull', None)


def _declarations(code):
    """The buffers the shader declares: name, group, binding, address space, access, scalar type."""
    source = re.sub(r'//.*$', '', re.sub(r'/\\*[\\s\\S]*?\\*/', '', code), flags=re.M)
    found = []
    for attributes, space, access, name, kind in _DECLARATION.findall(source):
        def attribute(key):
            match = re.search(r'@\\s*%s\\s*\\(\\s*(\\d+)\\s*\\)' % key, attributes)
            return int(match.group(1)) if match else 0
        scalars = set(re.findall(r'\\b(f32|i32|u32|f16)\\b', kind)) | {_SHORTHAND[s] for s in re.findall(r'\\b(?:vec[234]|mat[234]x[234])([fiuh])\\b', kind)}
        found.append({
            'name': name,
            'group': attribute('group'),
            'binding': attribute('binding'),
            'usage': space,
            'access': 'read_write' if space == 'storage' and access == 'read_write' else 'read',
            'scalar': next(iter(scalars)) if len(scalars) == 1 else None,
        })
    return found


def _buffers(code, specs):
    declared = _declarations(code)
    for name in specs:
        if not any(d['name'] == name for d in declared):
            raise ValueError('The shader has no buffer named %s (var<storage> or var<uniform>)' % name)
    buffers = []
    for d in declared:
        if d['name'] not in specs:
            raise ValueError("The shader's buffer %s is not in buffers" % d['name'])
        spec = specs[d['name']]
        if not isinstance(spec, (list, tuple, range, dict)):
            raise ValueError('The buffer %s is a list of numbers, or {data, size, fill, type, read}' % d['name'])
        fields = {'data': list(spec)} if isinstance(spec, (list, tuple, range)) else dict(spec)
        data = fields.get('data')
        size = fields.get('size')
        if (data is not None and not (isinstance(data, (list, tuple, range)) and all(_is_number(v) for v in data))) or (size is not None and not _positive(size)):
            raise ValueError('The buffer %s is a list of numbers, or {data, size, fill, type, read}' % d['name'])
        kind = fields.get('type') or d['scalar'] or 'f32'
        if kind not in _ARRAYS:
            raise ValueError('The type %s of the buffer %s is not supported (f32, i32, u32)' % (kind, d['name']))
        length = max(size or 0, len(data) if data is not None else 0)
        if length == 0:
            raise ValueError('The buffer %s needs data or size (its number of values)' % d['name'])
        read = fields.get('read')
        buffers.append(dict(d, type=kind, length=length, data=data, fill=fields.get('fill'), read=d['access'] == 'read_write' if read is None else read))
    return buffers


def _is_number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and value == value and abs(value) != float('inf')


def _positive(value, most=float('inf')):
    return isinstance(value, int) and not isinstance(value, bool) and 1 <= value <= most


def _bytes(buffer):
    size = max(4, buffer['length'] * 4)
    return -(-size // 16) * 16 if buffer['usage'] == 'uniform' else size


def _number(value):
    """A value as the summary shows it: integers whole, others to 6 significant digits."""
    if value == value and abs(value) != float('inf') and value == int(value) and abs(value) < 1e15:
        return str(int(value))
    return '%.6g' % value


class Result(dict):
    """The buffers read back, by name (lists of numbers), with \`timing\` and \`adapter\`."""

    def __init__(self, values, types, timing, adapter):
        super().__init__(values)
        self.types = types
        self.timing = timing
        self.adapter = adapter

    def __str__(self):
        lines = []
        for name, values in self.items():
            shown = values if len(values) <= _ENDS * 2 else values[:_ENDS] + ['…'] + values[-_ENDS:]
            line = '%s: %s[%d] = [%s]' % (name, self.types[name], len(values), ', '.join(v if v == '…' else _number(v) for v in shown))
            if len(values) > _ENDS * 2:
                line += '  min %s, max %s, mean %s' % (_number(min(values)), _number(max(values)), _number(sum(values) / len(values)))
            lines.append(line)
        timing, adapter = self.timing, self.adapter
        notes = [n for n in ['median of %d' % timing['samples'] if timing['samples'] > 1 else '', 'GPU timestamps' if timing['source'] == 'gpu' else 'wall clock', 'CPU emulation' if adapter['fallback'] else ''] if n]
        lines.append('time: %s ms per dispatch (%s)' % (_number(float('%.3g' % timing['ms'])), '; '.join(notes)))
        name = ' '.join(p for p in [adapter['vendor'], adapter['architecture']] if p) or adapter['description'] or 'unknown'
        lines.append('adapter: %s%s' % (name, ' (fallback adapter)' if adapter['fallback'] else ''))
        return '\\n'.join(lines)


def _adapter(adapter):
    info = getattr(adapter, 'info', None)

    def field(key, default=''):
        return default if _absent(info) else getattr(info, key, default)

    fallback = bool(field('isFallbackAdapter', False) or getattr(adapter, 'isFallbackAdapter', False)) or field('architecture') == 'swiftshader'
    return {'vendor': field('vendor'), 'architecture': field('architecture'), 'description': field('description'), 'fallback': fallback}


async def run(shader, buffers, dispatch=1, entry=None, repeat=1, features=()):
    """Runs the compute shader \`repeat\` times on the buffers; returns the \`Result\`."""
    specs = _buffers(shader, buffers)
    groups = list(dispatch) if isinstance(dispatch, (list, tuple)) else [dispatch]
    if not 1 <= len(groups) <= 3 or not all(_positive(n) for n in groups):
        raise ValueError('dispatch is 1 to 3 positive integers (workgroups in each dimension)')
    groups += [1] * (3 - len(groups))
    if not _positive(repeat, _MAX_REPEAT):
        raise ValueError('repeat is an integer from 1 to %d' % _MAX_REPEAT)
    total = sum(_bytes(b) for b in specs)
    if total > _MAX_BYTES:
        raise ValueError('The buffers take %d bytes, over the scale limit of %d bytes' % (total, _MAX_BYTES))
    gpu = getattr(js.navigator, 'gpu', None)
    if _absent(gpu):
        raise GPUUnavailable('This browser has no WebGPU')
    adapter = await gpu.requestAdapter()
    if _absent(adapter):
        raise GPUUnavailable('No GPU adapter is available')
    described = _adapter(adapter)
    missing = [f for f in features if not adapter.features.has(f)]
    if missing:
        raise GPUUnavailable('The GPU adapter lacks the feature %s' % ', '.join(missing))
    storage = [_bytes(b) for b in specs if b['usage'] == 'storage']
    uniform = [_bytes(b) for b in specs if b['usage'] == 'uniform']
    needs = {
        'maxBufferSize': max([4] + [_bytes(b) for b in specs]),
        'maxStorageBufferBindingSize': max([4] + storage),
        'maxUniformBufferBindingSize': max([4] + uniform),
        'maxStorageBuffersPerShaderStage': len(storage),
        'maxUniformBuffersPerShaderStage': len(uniform),
    }
    for limit, needed in needs.items():
        if needed > getattr(adapter.limits, limit):
            raise GPUUnavailable("The GPU adapter's limits are too low: %s %d < %d" % (limit, getattr(adapter.limits, limit), needed))
    timestamps = adapter.features.has('timestamp-query')
    try:
        device = await adapter.requestDevice(_js({'requiredFeatures': list(features) + (['timestamp-query'] if timestamps else []), 'requiredLimits': needs}))
    except JsException as error:
        raise GPUUnavailable("The GPU adapter's limits are too low: %s" % error) from None
    lost = []
    device.lost.then(create_once_callable(lambda info: lost.append(info.message) if info.reason != 'destroyed' else None))
    try:
        return await _dispatch(device, shader, specs, groups, entry, repeat, timestamps, described)
    except JsException as error:
        if lost:
            raise GPUUnavailable('The GPU device was lost: %s' % lost[0]) from None
        raise GPUError(str(error)) from None
    finally:
        device.destroy()


async def _dispatch(device, shader, specs, groups, entry, repeat, timestamps, adapter):
    usage = js.GPUBufferUsage
    device.pushErrorScope('validation')
    module = device.createShaderModule(_js({'code': shader}))
    errors = [m for m in (await module.getCompilationInfo()).messages if m.type == 'error']
    if errors:
        await device.popErrorScope()
        raise GPUError('The shader has errors:\\n' + '\\n'.join('%d:%d %s' % (m.lineNum, m.linePos, m.message) for m in errors))
    count = max([b['group'] + 1 for b in specs] + [0])
    layouts = [device.createBindGroupLayout(_js({'entries': [
        {'binding': b['binding'], 'visibility': js.GPUShaderStage.COMPUTE, 'buffer': {'type': 'uniform' if b['usage'] == 'uniform' else 'read-only-storage' if b['access'] == 'read' else 'storage'}}
        for b in specs if b['group'] == group
    ]})) for group in range(count)]
    stage = {'module': module, 'entryPoint': entry} if entry else {'module': module}
    pipeline = device.createComputePipeline(_js({'layout': device.createPipelineLayout(_js({'bindGroupLayouts': layouts})), 'compute': stage}))
    gpu_buffers = []
    for b in specs:
        buffer = device.createBuffer(_js({'size': _bytes(b), 'usage': (usage.UNIFORM if b['usage'] == 'uniform' else usage.STORAGE) | usage.COPY_SRC | usage.COPY_DST, 'mappedAtCreation': True}))
        values = getattr(js, _ARRAYS[b['type']]).new(buffer.getMappedRange())
        if b['data'] is not None:
            values.set(_js(list(b['data'])))
        elif b['fill']:
            values.fill(b['fill'])
        buffer.unmap()
        gpu_buffers.append(buffer)
    bind_groups = [device.createBindGroup(_js({'layout': layout, 'entries': [
        {'binding': b['binding'], 'resource': {'buffer': gpu_buffers[i]}} for i, b in enumerate(specs) if b['group'] == group
    ]})) for group, layout in enumerate(layouts)]

    def encode(encoder, writes=None):
        compute_pass = encoder.beginComputePass(_js({'timestampWrites': writes} if writes else {}))
        compute_pass.setPipeline(pipeline)
        for i, group in enumerate(bind_groups):
            compute_pass.setBindGroup(i, group)
        compute_pass.dispatchWorkgroups(*groups)
        compute_pass.end()

    samples = []
    times = None
    if timestamps:
        queries = repeat * 2
        query_set = device.createQuerySet(_js({'type': 'timestamp', 'count': queries}))
        resolved = device.createBuffer(_js({'size': queries * 8, 'usage': usage.QUERY_RESOLVE | usage.COPY_SRC}))
        times = device.createBuffer(_js({'size': queries * 8, 'usage': usage.MAP_READ | usage.COPY_DST}))
        encoder = device.createCommandEncoder()
        for i in range(repeat):
            encode(encoder, {'querySet': query_set, 'beginningOfPassWriteIndex': i * 2, 'endOfPassWriteIndex': i * 2 + 1})
        encoder.resolveQuerySet(query_set, 0, queries, resolved, 0)
        encoder.copyBufferToBuffer(resolved, 0, times, 0, queries * 8)
        device.queue.submit(_js([encoder.finish()]))
    else:
        for _ in range(repeat):
            encoder = device.createCommandEncoder()
            encode(encoder)
            started = js.performance.now()
            device.queue.submit(_js([encoder.finish()]))
            await device.queue.onSubmittedWorkDone()
            samples.append(js.performance.now() - started)
    shown = [(b, device.createBuffer(_js({'size': _bytes(b), 'usage': usage.MAP_READ | usage.COPY_DST})), gpu_buffers[i]) for i, b in enumerate(specs) if b['read']]
    encoder = device.createCommandEncoder()
    for b, copy, buffer in shown:
        encoder.copyBufferToBuffer(buffer, 0, copy, 0, _bytes(b))
    device.queue.submit(_js([encoder.finish()]))
    error = await device.popErrorScope()
    if not _absent(error):
        raise GPUError('WebGPU reported an error: %s' % error.message)

    if times is not None:
        await times.mapAsync(js.GPUMapMode.READ)
        ns = js.BigUint64Array.new(times.getMappedRange()).to_py().tolist()
        samples = [(ns[i * 2 + 1] - ns[i * 2]) / 1e6 for i in range(repeat)]
    values = {}
    for b, copy, _buffer in shown:
        await copy.mapAsync(js.GPUMapMode.READ)
        values[b['name']] = getattr(js, _ARRAYS[b['type']]).new(copy.getMappedRange(), 0, b['length']).to_py().tolist()
    ordered = sorted(samples)
    middle = len(ordered) // 2
    ms = ordered[middle] if len(ordered) % 2 else (ordered[middle - 1] + ordered[middle]) / 2
    timing = {'ms': ms, 'samples': len(samples), 'source': 'gpu' if timestamps else 'wall'}
    return Result(values, {b['name']: b['type'] for b, _copy, _buffer in shown}, timing, adapter)


def run_sync(shader, buffers, **options):
    """\`run\` without \`await\`, where the browser has JavaScript Promise Integration (JSPI)."""
    if not can_run_sync():
        raise RuntimeError('run_sync needs JavaScript Promise Integration (JSPI), which this browser lacks; use \`await presmium_gpu.run(...)\`')
    return _run_sync(run(shader, buffers, **options))
`),r.runPython(`import sys\nsys.path.append(${JSON.stringify(t)})`),r}function a(e){return r??=i(e).catch(e=>{throw r=void 0,e}),r}let o=e=>self.postMessage(e);function s(e,t){let n=e.globals.get(`_pm_awaits`);try{return n(t)}finally{n.destroy()}}self.onmessage=async({data:t})=>{let{id:r,kind:i,request:c,indexURL:l,maxEvents:u}=t;try{let e=await a(l);o({id:r,type:`started`});let t=i===`run`&&s(e,c.code),d=e.globals.get(i===`trace`?`_pm_trace`:i===`end`?`_pm_end`:t?`_pm_run_await`:`_pm_run`);try{let e=performance.now(),a=[c.code,JSON.stringify(c.args??{}),c.stdin??``,JSON.stringify(c.files??{}),u,c.session??null],s=i===`end`?(d(c.session??``),`null`):i===`run`&&(t||n)?await(t?d(...a):d.callPromising(...a)):d(...a);o({id:r,type:`done`,value:JSON.parse(s),durationMs:Math.round(performance.now()-e)})}finally{d.destroy()}}catch(t){o({id:r,type:`failed`,error:e(t)})}}})();