from __future__ import annotations

import json
import subprocess
import sys
import unittest
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
VIDEO = ROOT / 'dist' / 'celestial-archive.mp4'
sys.path.insert(0, str(ROOT / 'scripts'))
from render import DURATION, FPS, FRAME_COUNT, H, W, ProceduralScene  # noqa: E402


class ProjectIntegrityTests(unittest.TestCase):
    def test_required_sources_exist(self):
        required = [
            'index.html', 'preview.html', 'src/scene.js', 'scripts/render.py', 'scripts/build_preview.py',
            'scripts/make_audio.py', 'ART_DIRECTION.md', 'README.md',
            'requirements.txt', '.github/workflows/render.yml',
        ]
        for relative in required:
            with self.subTest(path=relative):
                self.assertTrue((ROOT / relative).is_file())

    def test_seeded_scene_hooks_are_present(self):
        source = (ROOT / 'src' / 'scene.js').read_text(encoding='utf-8')
        self.assertIn('window.renderFrame=renderFrame', source)
        self.assertIn('window.setSceneSeed = setSeed', source)
        self.assertIn('COUNT = 24000', source)

    def test_site_loader_is_accessible_replayable_and_embedded_in_preview(self):
        index = (ROOT / 'index.html').read_text(encoding='utf-8')
        loader = (ROOT / 'src' / 'site-loader.js').read_text(encoding='utf-8')
        builder = (ROOT / 'scripts' / 'build_preview.py').read_text(encoding='utf-8')

        self.assertIn('id="site-loader"', index)
        self.assertIn('role="status"', index)
        self.assertIn('aria-live="polite"', index)
        self.assertIn('class="loader-ring"', index)
        self.assertIn('class="loader-left-dots"', index)
        self.assertIn('class="loader-streak"', index)
        self.assertIn('id="skipLoader"', index)
        self.assertIn('id="replayLoader"', index)
        self.assertIn('@media(prefers-reduced-motion:reduce)', index)
        self.assertIn('window.sceneReady === true', loader)
        self.assertIn('replay.addEventListener("click", showLoader)', loader)
        self.assertIn('event.key === "Escape"', loader)
        self.assertIn('setTimeout(() => hideLoader(true), 2600)', loader)
        self.assertIn('src/site-loader.js', index)
        self.assertIn('src/site-loader.js', builder)

        subprocess.run([sys.executable, str(ROOT / 'scripts' / 'build_preview.py')], check=True)
        preview = (ROOT / 'preview.html').read_text(encoding='utf-8')
        self.assertIn('id="site-loader"', preview)
        self.assertIn('Preparing your experience', preview)
        self.assertNotIn('src/site-loader.js', preview)
        self.assertIn('replay.addEventListener("click", showLoader)', preview)

    def test_python_renderer_reproduces_same_seed(self):
        first = ProceduralScene(842713).render(0.8)
        second = ProceduralScene(842713).render(0.8)
        self.assertEqual(first.shape, (H, W, 3))
        self.assertTrue(np.array_equal(first, second))

    def test_python_renderer_changes_with_seed(self):
        first = ProceduralScene(842713).render(0.8)
        alternate = ProceduralScene(842714).render(0.8)
        self.assertFalse(np.array_equal(first, alternate))

    def test_scene_evolves_across_the_film(self):
        opening = ProceduralScene(842713).render(1.0)
        finale = ProceduralScene(842713).render(12.8)
        self.assertGreater(float(np.mean(np.abs(opening.astype(np.int16) - finale.astype(np.int16)))), 2.0)

    def test_mp4_streams_and_timing(self):
        self.assertTrue(VIDEO.is_file(), 'Run scripts/render.py before this test')
        data = json.loads(subprocess.check_output([
            'ffprobe', '-v', 'error', '-show_entries',
            'format=duration,size:stream=codec_type,codec_name,width,height,avg_frame_rate,nb_frames,sample_rate,channels',
            '-of', 'json', str(VIDEO)
        ], text=True))
        streams = data['streams']
        video = next(stream for stream in streams if stream['codec_type'] == 'video')
        audio = next(stream for stream in streams if stream['codec_type'] == 'audio')
        self.assertEqual((video['width'], video['height']), (W, H))
        self.assertEqual(video['codec_name'], 'h264')
        self.assertEqual(video['avg_frame_rate'], f'{FPS}/1')
        self.assertEqual(int(video['nb_frames']), FRAME_COUNT)
        self.assertEqual(audio['codec_name'], 'aac')
        self.assertEqual(audio['sample_rate'], '48000')
        self.assertEqual(audio['channels'], 2)
        self.assertAlmostEqual(float(data['format']['duration']), DURATION, delta=.04)
        subprocess.run(['ffmpeg', '-v', 'error', '-i', str(VIDEO), '-f', 'null', '-'], check=True)


if __name__ == '__main__':
    unittest.main(verbosity=2)
