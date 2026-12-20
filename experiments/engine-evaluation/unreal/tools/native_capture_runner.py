"""Bounded native capture runner, adapted from Broken Sky game/Tools/run_game.ps1.

Copyright notice and MIT terms are in BROKEN-SKY-LICENSE.txt. See README.md.
Usage: python3 native_capture_runner.py --image PATH --log PATH --timeout 120 -- COMMAND ...
The command must write PATH. Existing images are never accepted as fresh evidence.
"""
import argparse
import pathlib
import subprocess
import time


def run(command, image, log, timeout):
    image, log = pathlib.Path(image), pathlib.Path(log)
    previous = image.stat().st_mtime_ns if image.exists() else None
    log.parent.mkdir(parents=True, exist_ok=True)
    with log.open('wb') as output:
        process = subprocess.Popen(command, stdout=output, stderr=subprocess.STDOUT)
        try:
            deadline = time.monotonic() + timeout
            while time.monotonic() < deadline:
                if image.exists() and image.stat().st_mtime_ns != previous and image.stat().st_size:
                    return image
                if process.poll() is not None:
                    raise RuntimeError(f'Process exited {process.returncode} before capture; see {log}')
                time.sleep(0.2)
            raise TimeoutError(f'Capture timed out; see {log}')
        finally:
            if process.poll() is None:
                process.terminate()
                try:
                    process.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    process.kill()
                    process.wait()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--image', required=True)
    parser.add_argument('--log', required=True)
    parser.add_argument('--timeout', type=float, default=120)
    parser.add_argument('command', nargs=argparse.REMAINDER)
    args = parser.parse_args()
    command = args.command[1:] if args.command[:1] == ['--'] else args.command
    if not command:
        parser.error('provide an executable and arguments after --')
    print(run(command, args.image, args.log, args.timeout))
