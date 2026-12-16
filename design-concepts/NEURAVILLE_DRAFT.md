# Neuraville: draft site content (not on the site yet)

Everything below is a draft for you to correct. Lines marked CHECK are things I could not confirm or that may not be public.

## 1. Professional Experience entry

**Title:** Solutions Engineer, Neuraville
**Dates:** July 2026 to present
**Summary (card):** Solutions engineer at Neuraville, the company behind FEAGI and Neurorobotics Studio. I build brain-inspired
control circuits for robot arms and hands, and the demos that show what they can do.

**Body:**
- Neuraville makes FEAGI, an open-source, brain-inspired engine for controlling robots, and Neurorobotics Studio, the
  desktop app for building and testing those "brains".
- My work is building working robot behaviours on that platform: vision, pick and place, and memory circuits for robot
  arms, in simulation and on real hardware. CHECK: is "on real hardware" right, and which robots can I name?
- I also record and cut the demo videos for these projects. Several are on the Neuraville YouTube channel
  (https://www.youtube.com/@Neuraville). CHECK: which videos are yours? I could not open YouTube from here.

**Tags:** Robotics, FEAGI, Neurorobotics Studio, MuJoCo, Python, Computer Vision

**On the title:** your title is Solutions Engineer. I would keep that as the title and let the description say robotics,
rather than writing "Robotics Engineer", because an employer checking LinkedIn will see Solutions Engineer.

## 2. Project entry: Jenga mimic

**Title:** Jenga mimic: a robot arm that copies what you build
**Category:** Robotics (linked from the Neuraville entry)
**Timeframe:** December 2026 CHECK
**Summary (card):** A robot arm watches a person lay out Jenga bricks and builds the same layout itself. It can also
remember layouts and rebuild them from a hand gesture. All of the logic runs in a spiking neural network, with no scripted
moves.

**Body:**
- A person lays out up to five Jenga bricks on a mat under an overhead camera. A UFACTORY xArm 6 with a gripper picks
  bricks from its supply and builds the same layout, matching each brick's position and rotation.
  CHECK: the notes say the arm runs in the MuJoCo simulator while the camera watches a real table. Is there a real arm too?
- It also has a memory. Show it a layout together with a finger-count gesture and it stores the pair. Later, show the
  gesture over an empty mat and the arm rebuilds that layout. It holds five layouts.
- Brick detection, sequencing, rotation and memory all live in one FEAGI brain of about 240,000 neurons and 3 million
  synapses. The code around it only passes camera pixels in and joint positions out. Nothing is a scripted pick.
- I then cut the brain into reusable building blocks (for example "Pattern memory" and "Pick-and-place arm skill") and
  rebuilt it from those blocks to prove the rebuilt brain behaves the same.
  CHECK: the blocks are on Brain Hub staging, not public yet. Leave this line out until they are?

**Media:** the demo clips in `Documents\FEAGI\Genomes\jenga_mimic\demo_2026-12-12\clips\` (for example
`alt_copy_realtime_1brick_v4.mp4`, `alt_memory_realtime.mp4`). CHECK: are these cleared to post? They were cut for an
internal pitch.

**Left out on purpose:** the pitch, internal bug lists, colleague names, and anything about unreleased Studio features.

## 3. Other possible Neuraville projects (I found folders, have not read them)
- `Desktop\neuromaker-esp32-hand-20260819` (ESP32 robot hand, August 2026)
- `Downloads\feagi-webcam`, `Desktop\FeagiDemo`, `Documents\SolvingRoboticsAI`
- A YouTube video from about August 2026, "Building brains for robots using natural language"
  (https://www.youtube.com/watch?v=5OramO7J8go): is that one yours?
