import pathlib
import sys
import tempfile
import unittest
from native_capture_runner import run

class CaptureTests(unittest.TestCase):
    def test_fresh_capture(self):
        with tempfile.TemporaryDirectory() as directory:
            image = pathlib.Path(directory)/'capture.png'
            result = run([sys.executable, '-c', 'import pathlib,sys,time; pathlib.Path(sys.argv[1]).write_bytes(b"image"); time.sleep(2)', str(image)], image, pathlib.Path(directory)/'log', 5)
            self.assertEqual(result.read_bytes(), b'image')

    def test_stale_capture_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            image = pathlib.Path(directory)/'capture.png'
            image.write_bytes(b'old')
            with self.assertRaises(RuntimeError):
                run([sys.executable, '-c', 'pass'], image, pathlib.Path(directory)/'log', 5)

if __name__ == '__main__':
    unittest.main()
