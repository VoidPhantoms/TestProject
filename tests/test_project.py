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
            'index.html', 'celestial-archive.html', 'preview.html', 'src/scene.js', 'scripts/render.py', 'scripts/build_preview.py',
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

    def test_site_loader_uses_uploaded_reference_video(self):
        index = (ROOT / 'celestial-archive.html').read_text(encoding='utf-8')
        loader = (ROOT / 'src' / 'site-loader.js').read_text(encoding='utf-8')
        builder = (ROOT / 'scripts' / 'build_preview.py').read_text(encoding='utf-8')
        video_path = ROOT / 'assets' / 'site-loader.webm'
        poster_path = ROOT / 'assets' / 'site-loader-poster.webp'

        self.assertTrue(video_path.is_file())
        self.assertTrue(poster_path.is_file())
        self.assertIn('background:#000', index)
        self.assertIn('width:min(82vmin,192px);height:min(82vmin,192px)', index)
        self.assertIn('autoplay muted playsinline preload="auto"', index)
        self.assertNotIn('muted loop playsinline', index)
        self.assertIn('src="assets/site-loader.webm"', index)
        self.assertIn('poster="assets/site-loader-poster.webp"', index)
        self.assertIn('id="replayLoader"', index)
        self.assertIn('aria-hidden="true" tabindex="-1">', index)
        self.assertIn('PLAYBACK_FALLBACK_MS = 3600', loader)
        self.assertIn('video.addEventListener("playing", clearPlaybackFallback)', loader)
        self.assertIn('video.addEventListener("waiting", schedulePlaybackFallback)', loader)
        self.assertIn('window.sceneReady === true', loader)
        self.assertIn('replay.addEventListener("click", startReplay)', loader)
        self.assertIn('video.addEventListener("ended", handleVideoEnded)', loader)
        self.assertIn('video.addEventListener("error", schedulePlaybackFallback)', loader)
        self.assertIn('event.key === "Escape"', loader)
        self.assertIn('video.pause()', loader)
        self.assertIn('base64.b64encode', builder)

        ffprobe = __import__('shutil').which('ffprobe')
        if ffprobe:
            info = json.loads(subprocess.check_output([
                ffprobe, '-v', 'error', '-count_frames', '-show_entries',
                'stream=codec_name,width,height,avg_frame_rate,codec_type,nb_read_frames:format=duration',
                '-of', 'json', str(video_path)
            ], text=True))
            streams = info['streams']
            video = next(s for s in streams if s['codec_type'] == 'video')
            self.assertEqual(video['codec_name'], 'vp9')
            self.assertEqual((video['width'], video['height']), (192, 192))
            self.assertEqual(video['avg_frame_rate'], '24/1')
            self.assertEqual(int(video['nb_read_frames']), 75)
            self.assertAlmostEqual(float(info['format']['duration']), 3.125, delta=.02)
            self.assertEqual(len(streams), 1, 'Loader media must not include source audio')

        subprocess.run(['node', '--check', str(ROOT / 'src' / 'site-loader.js')], check=True)
        subprocess.run([sys.executable, str(ROOT / 'scripts' / 'build_preview.py')], check=True)
        preview = (ROOT / 'preview.html').read_text(encoding='utf-8')
        self.assertIn('id="site-loader-media"', preview)
        self.assertIn('data:video/webm;base64,', preview)
        self.assertIn('data:image/webp;base64,', preview)
        self.assertIn('video.addEventListener("ended", handleVideoEnded)', preview)
        self.assertNotIn('assets/site-loader.webm', preview)
        self.assertNotIn('assets/site-loader-poster.webp', preview)


    def test_portfolio_homepage_is_copied_without_ai_features(self):
        html = (ROOT / 'index.html').read_text(encoding='utf-8')
        self.assertIn('<title>VoidPhantoms — Interactive Engineering Portfolio</title>', html)
        self.assertIn('id="cosmic-background"', html)
        self.assertIn('id="void-scene"', html)
        self.assertIn('id="prime-chart"', html)
        self.assertIn('id="living-preview"', html)
        self.assertIn('id="command-dialog"', html)
        self.assertIn('href="https://voidphantoms.github.io/TestProject/"', html)
        self.assertIn('https://voidphantoms.github.io/VoidPhantoms/games/tic-tac-toe/', html)
        self.assertIn('https://voidphantoms.github.io/VoidPhantoms/tools/scientific-calculator/', html)
        self.assertNotIn('vp-ai-shell', html)
        self.assertNotIn('workers.dev', html)
        self.assertNotIn('assistant.js', html)
        self.assertNotIn('assistant.css', html)
        self.assertNotIn('mr-void-mascot.svg', html)
        for relative in (
            'app.js', 'prime.js', 'cosmic-bg.js', 'motion.js',
            'styles.css', 'prime.css', 'cosmic-bg.css', 'motion.css',
            'offline-arcade-link.css', 'brand-identity.css',
            'favicon.svg', 'assets/voidphantoms-original-logo.svg',
            'assets/agent-skills-library-preview.webp', 'assets/orrery-app-preview.webp',
        ):
            with self.subTest(path=relative):
                self.assertTrue((ROOT / relative).is_file(), relative)


    def test_hero_matches_reference_layout_and_preserves_destinations(self):
        html = (ROOT / 'index.html').read_text(encoding='utf-8')
        hero = html.split('<section class="hero section-wrap hero-redesign" id="top"', 1)[1].split('</section>', 1)[0]
        self.assertLess(hero.index('class="hero-copy"'), hero.index('class="hero-visual"'))
        self.assertLess(hero.index('class="hero-visual"'), hero.index('class="hero-feature-strip"'))
        self.assertIn('class="hero-quicklinks"', hero)
        self.assertIn('id="void-scene"', hero)
        self.assertIn('class="hero-feature-card"', hero)
        for destination in (
            'https://voidphantoms.github.io/VoidPhantoms/games/voting/',
            'https://github.com/VoidPhantoms',
            'https://voidphantoms.github.io/VoidPhantoms/games/tic-tac-toe/',
            'https://voidphantoms.github.io/VoidPhantoms/tools/scientific-calculator/',
            'https://voidphantoms.github.io/VoidPhantoms/games/guess-the-number/',
            'https://voidphantoms.github.io/VoidPhantoms/liquid/',
            'https://voidphantoms.github.io/AETHER-DRIFT/',
            'href="#work"',
        ):
            with self.subTest(destination=destination):
                self.assertIn(destination, hero)
        self.assertLess(hero.index('href="https://voidphantoms.github.io/AETHER-DRIFT/"'), hero.index('href="#work"'))

        self.assertTrue((ROOT / 'SmartSelect_20270101_123747_Instagram.png').is_file())
        self.assertNotIn('SmartSelect_20270101_123747_Instagram.png', hero)
        css = (ROOT / 'hero-layout.css').read_text(encoding='utf-8')
        self.assertIn('@media(max-width:760px)', css)
        self.assertIn('prefers-reduced-motion', css)
        self.assertIn('.hero-feature-strip', css)


    def test_navigation_hides_arcade_calculator_and_guess_number_but_hero_keeps_links(self):
        html = (ROOT / 'index.html').read_text(encoding='utf-8')
        main_nav = html.split('<nav class="main-nav"', 1)[1].split('</nav>', 1)[0]
        mobile_nav = html.split('<nav class="mobile-nav"', 1)[1].split('</nav>', 1)[0]
        for label in ('Arcade', 'Calculator', 'Guess Number', 'Scientific Calculator', 'Guess the Number'):
            with self.subTest(menu_label=label):
                self.assertNotIn(f'>{label}<', main_nav)
                self.assertNotIn(f'>{label}<', mobile_nav)
        for href in (
            'https://voidphantoms.github.io/VoidPhantoms/games/tic-tac-toe/',
            'https://voidphantoms.github.io/VoidPhantoms/tools/scientific-calculator/',
            'https://voidphantoms.github.io/VoidPhantoms/games/guess-the-number/',
        ):
            with self.subTest(hero_destination=href):
                self.assertIn(href, html.split('<section class="hero section-wrap hero-redesign" id="top"', 1)[1].split('</section>', 1)[0])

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


    def test_hero_typography_has_clear_headline_body_and_label_hierarchy(self):
        css = (ROOT / 'hero-layout.css').read_text(encoding='utf-8')
        self.assertIn('font-size:clamp(3.55rem,6.15vw,6rem)', css)
        self.assertIn('font-size:clamp(15px,1.12vw,16.5px)', css)
        self.assertIn('.hero-redesign .hero-feature-copy strong', css)
        self.assertIn('.hero-redesign .hero-feature-copy span', css)
        self.assertIn('@media(max-width:760px)', css)
        self.assertIn('@media(max-width:420px)', css)
