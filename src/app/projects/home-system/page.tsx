import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Home System | Obadiah Bernstein",
  description:
    "My apartment's home system: a voice assistant called Oba that runs on my own computers, animated light shows laid out on a floor plan, dashboards on an Echo, a TV and a CRT, and lights I can dim by raising a hand.",
};

const TAGS = ["Home Automation", "Home Assistant", "Voice Assistant", "Local LLM", "Python", "FEAGI", "Computer Vision"];

function Figure({ src, alt, width, height, caption }: { src: string; alt: string; width: number; height: number; caption: string }) {
  return (
    <figure>
      <div className="media-frame is-image">
        <Image src={src} alt={alt} width={width} height={height} />
      </div>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

/** Which machine does which job. */
function Machines() {
  const cols = [
    { name: "Living-room laptop", lines: ["Home Assistant", "microphone and wake word", "light show engine", "Oba's voice", "backup speech-to-text"] },
    { name: "Desktop", lines: ["main speech-to-text", "the brain for hand control", "Oba at my desk"] },
    { name: "Bedroom laptop", lines: ["the language model", "Oba in the bedroom"] },
    { name: "Echo", lines: ["dashboard", "living-room speaker", "Spotify"] },
  ];
  const w = 215;
  const gap = 20;
  const total = cols.length * w + (cols.length - 1) * gap;
  return (
    <figure>
      <div className="diagram">
        <svg viewBox={`0 0 ${total} 176`} role="img" aria-label="Four machines and their jobs. Living-room laptop: Home Assistant, microphone and wake word, light show engine, Oba's voice, backup speech-to-text. Desktop: main speech-to-text, the brain for hand control, Oba at my desk. Bedroom laptop: the language model, Oba in the bedroom. Echo: dashboard, living-room speaker, Spotify.">
          {cols.map((c, i) => {
            const x = i * (w + gap);
            return (
              <g key={c.name}>
                <rect x={x} y={0} width={w} height={40} fill={i === 0 ? "var(--teal)" : "var(--walnut)"} />
                <text x={x + 14} y={26} fill="var(--cream)" fontSize="15" fontWeight="600">{c.name}</text>
                <rect x={x} y={40} width={w} height={136} fill="none" stroke="var(--walnut)" strokeWidth="1.4" />
                {c.lines.map((l, k) => (
                  <text key={l} x={x + 14} y={66 + k * 23} fill="var(--ink)" fontSize="14">{l}</text>
                ))}
              </g>
            );
          })}
        </svg>
      </div>
      <figcaption>
        Where each job runs. The living-room laptop (green) is the hub and stays on. The desktop and the bedroom
        laptop have the graphics cards.
      </figcaption>
    </figure>
  );
}

/** A row of steps with arrows. `skip` draws a bypass from one step over the next. */
function Flow({ steps, label, skip, skipNote }: { steps: { name: string; note: string }[]; label: string; skip?: number; skipNote?: string }) {
  const w = 150;
  const gap = 22;
  const top = skip === undefined ? 8 : 44;
  const total = steps.length * w + (steps.length - 1) * gap;
  return (
    <svg viewBox={`0 0 ${total} ${top + 72}`} role="img" aria-label={label}>
      {steps.map((s, i) => {
        const x = i * (w + gap);
        return (
          <g key={s.name}>
            <rect x={x} y={top} width={w} height={64} fill="var(--walnut)" />
            <text x={x + w / 2} y={top + 28} textAnchor="middle" fill="var(--cream)" fontSize="15" fontWeight="600">{s.name}</text>
            <text x={x + w / 2} y={top + 48} textAnchor="middle" fill="var(--cream)" fontSize="12">{s.note}</text>
            {i < steps.length - 1 && (
              <path d={`M${x + w + 3} ${top + 32} h${gap - 9} m-5 -5 l5 5 l-5 5`} fill="none" stroke="var(--ink)" strokeWidth="1.6" />
            )}
          </g>
        );
      })}
      {skip !== undefined && (
        <>
          <path
            d={`M${skip * (w + gap) + w / 2} ${top - 2} V20 H${(skip + 2) * (w + gap) + w / 2} V${top - 4} m-5 -6 l5 6 l5 -6`}
            fill="none"
            stroke="var(--cognac)"
            strokeWidth="1.6"
          />
          <text x={(skip + 1) * (w + gap) + w / 2} y={13} textAnchor="middle" fill="var(--cognac-deep)" fontSize="13">{skipNote}</text>
        </>
      )}
    </svg>
  );
}

/** The lights in the order a sweep reaches them. A schematic: counts are real, the layout is not. */
function LightMap() {
  const zones: { name: string; ceiling: number; lamp: number; candle: number; plug: number }[] = [
    { name: "Living room", ceiling: 1, lamp: 0, candle: 3, plug: 1 },
    { name: "Dining room, kitchen", ceiling: 4, lamp: 2, candle: 0, plug: 1 },
    { name: "Hallway, bathroom", ceiling: 3, lamp: 0, candle: 0, plug: 0 },
    { name: "Bedroom", ceiling: 3, lamp: 4, candle: 0, plug: 0 },
  ];
  const w = 215;
  const gap = 20;
  const h = 120;
  const total = zones.length * w + (zones.length - 1) * gap;
  return (
    <figure>
      <div className="diagram">
        <svg viewBox={`0 0 ${total} ${h + 84}`} role="img" aria-label="Four groups of lights in the order a sweep reaches them. Living room: one ceiling light, three candle bulbs, one lamp on a plug. Dining room and kitchen: four ceiling lights, two lamps, one lamp on a plug. Hallway and bathroom: three ceiling lights. Bedroom: three ceiling lights and four lamps.">
          {zones.map((z, i) => {
            const x = i * (w + gap);
            const marks = [
              ...Array(z.ceiling).fill("ceiling"),
              ...Array(z.lamp).fill("lamp"),
              ...Array(z.candle).fill("candle"),
              ...Array(z.plug).fill("plug"),
            ] as string[];
            return (
              <g key={z.name}>
                <rect x={x} y={0} width={w} height={h} fill="none" stroke="var(--ink)" strokeWidth="2" />
                <text x={x + 14} y={26} fontSize="14" fill="var(--walnut)">{z.name}</text>
                {marks.map((m, k) => {
                  const cx = x + 28 + (k % 6) * 30;
                  const cy = 62 + Math.floor(k / 6) * 30;
                  if (m === "plug") return <rect key={k} x={cx - 8} y={cy - 8} width={16} height={16} fill="var(--teal)" />;
                  if (m === "candle") return <circle key={k} cx={cx} cy={cy} r={7} fill="var(--mustard)" stroke="var(--ink)" strokeWidth="1" />;
                  return <circle key={k} cx={cx} cy={cy} r={8} fill={m === "ceiling" ? "var(--walnut)" : "var(--cognac)"} />;
                })}
              </g>
            );
          })}
          <path d={`M20 ${h + 22} H${total - 20} m-7 -6 l7 6 l-7 6`} fill="none" stroke="var(--cognac)" strokeWidth="1.6" />
          <text x={total / 2} y={h + 44} textAnchor="middle" fontSize="13" fill="var(--cognac-deep)">a sweep travels this way</text>
          <g transform={`translate(0 ${h + 62})`} fontSize="13" fill="var(--walnut)">
            <circle cx={8} cy={8} r={8} fill="var(--walnut)" />
            <text x={24} y={13}>ceiling light</text>
            <circle cx={140} cy={8} r={8} fill="var(--cognac)" />
            <text x={156} y={13}>lamp</text>
            <circle cx={222} cy={8} r={7} fill="var(--mustard)" stroke="var(--ink)" strokeWidth="1" />
            <text x={238} y={13}>candle bulb</text>
            <rect x={336} y={0} width={16} height={16} fill="var(--teal)" />
            <text x={360} y={13}>lamp on a smart plug</text>
          </g>
        </svg>
      </div>
      <figcaption>
        The lights, grouped in the order a sweep reaches them. The counts are real; the layout is only a sketch.
      </figcaption>
    </figure>
  );
}

export default function HomeSystemPage() {
  return (
    <main className="reading">
      <Link href="/projects/robotics" className="back">← Robotics / Product Production</Link>

      <header className="reading-head reading-inner">
        <p className="label">Home automation, ongoing</p>
        <h1 className="display">Home System</h1>
        <p className="when">July to November 2026</p>
        <p className="lede">
          My apartment has a voice assistant called Oba. I say &ldquo;Hey Oba&rdquo; and he turns lights on, plays
          music, answers questions about the weather, and adds things to the shopping list. The listening, the
          understanding and the talking all happen on my own computers. He also runs animated light shows, shows up
          on three screens, and there is a second way to dim the lights by raising a hand.
        </p>
        <p className="tags">{TAGS.join(" / ")}</p>
      </header>

      <div className="prose reading-inner">
        <Figure
          src="/projects/home-system/echo-dashboard.png"
          alt="A screen showing a photo of a birdhouse against a blue sky, with a clock card reading 1:22 PM and a weather card in the top left. A cartoon character with a grey face and swept-back brown hair is rising from the bottom edge."
          width={960}
          height={480}
          caption="The living-room screen just after I said “Hey Oba”. Oba rises from the bottom edge and stays up for as long as he is listening."
        />

        <dl className="spec">
          <div><dt>Lights</dt><dd>20 smart bulbs, 2 lamps on smart plugs</dd></div>
          <div><dt>Hub</dt><dd>Home Assistant on an old laptop</dd></div>
          <div><dt>Wake word</dt><dd>&ldquo;Hey Oba&rdquo;, my own openWakeWord model</dd></div>
          <div><dt>Speech to text</dt><dd>Whisper, on my own graphics cards</dd></div>
          <div><dt>Language model</dt><dd>Qwen 3.5 4B, run with Ollama</dd></div>
          <div><dt>Voice</dt><dd>Kokoro</dd></div>
          <div><dt>Screens</dt><dd>An Echo, a portrait TV, a CRT</dd></div>
        </dl>

        <h2>What is in it</h2>
        <p>
          Oba is a cartoon character I have been drawing since I was a kid. Here he is the face and voice of the
          apartment. The bulbs are ordinary cloud-connected ones from two brands, already set up in Home Assistant.
          Everything on this page is what I built on top of that.
        </p>
        <Machines />
        <p>
          Three computers share the work. An old laptop in the living room runs Home Assistant and stays on all the
          time. My desktop has the fast graphics card, so it does the speech recognition when it is awake. A second
          laptop in the bedroom has a smaller graphics card and runs the language model. An Echo with a screen does
          no thinking at all: it shows the dashboard and plays Oba&apos;s replies.
        </p>

        <h2>Getting it to hear &ldquo;Hey Oba&rdquo;</h2>
        <p>
          No wake-word model ships with a made-up name, so I trained one with openWakeWord. The first version
          learned from 20,000 computer-generated voices saying &ldquo;hey oba&rdquo;, with phrases like &ldquo;hey
          Obama&rdquo;, &ldquo;hey Oprah&rdquo; and &ldquo;hey Ollie&rdquo; as things it must not react to. On the
          training tool&apos;s own test it caught about 43% of the wake phrases. In the room it was plainly deaf.
        </p>
        <p>
          So I recorded myself: 65 clips at my desk microphone and 26 through the Echo&apos;s microphone across the
          room. Each clip was copied 80 times with a different room echo and background music mixed in. About a third
          of the copies were turned up until they clipped, because that is what the Echo&apos;s microphone does to a
          voice. The retrained model catches 57% on the test. That test now includes my own voice, so the two numbers
          are not a clean comparison. False triggers went up as well, from under one every three hours to about 1.4
          an hour.
        </p>
        <p>
          It is better and still not good, and I run it with a low trigger threshold to make up for it. A false
          trigger used to pulse the lights green, which is the sign that Oba is listening. Now the pulse waits for a
          quarter of a second of real speech after the wake word, so the TV no longer sets it off.
        </p>

        <h2>From a sentence to an action</h2>
        <figure>
          <div className="diagram">
            <Flow
              label="The path of a voice command: wake word, speech to text, clean-up, fast matcher, language model, Home Assistant. A matched command skips the language model."
              skip={3}
              skipNote="matched: skip the model"
              steps={[
                { name: "Wake word", note: "hears Hey Oba" },
                { name: "Speech to text", note: "desktop, or laptop" },
                { name: "Clean-up", note: "fixes misheard words" },
                { name: "Fast matcher", note: "known phrases, 0.2 s" },
                { name: "Language model", note: "the rest, 2 to 3 s" },
                { name: "Home Assistant", note: "does it" },
              ]}
            />
          </div>
          <figcaption>
            What happens to a command. One the matcher knows goes over the top path and never reaches the language
            model.
          </figcaption>
        </figure>
        <p>
          The desktop turns speech into text fastest, but it is not always on. A small proxy on the laptop checks
          the desktop once a second. When a command comes in it tries the desktop first, and if there is no answer
          within 80 milliseconds it uses the laptop&apos;s own slower copy of Whisper. Every &ldquo;Hey Oba&rdquo;
          also sends a wake-up packet to the desktop, so it has started booting while I am still talking.
        </p>
        <p>
          The text then goes through my own routing step. It strips the wake word and repairs known mishearings. A
          question goes straight to the language model. A plain command goes to Home Assistant&apos;s built-in phrase
          matcher, which answers in about 0.2 seconds, and only if that fails does the language model get it, which
          takes 2 to 3 seconds. Something said in one breath, like &ldquo;turn off the kitchen light and make the
          candles blue, then play jazz&rdquo;, is split into parts and each part takes the same route. If the bedroom
          laptop is off, I get the built-in answer after a timeout.
        </p>

        <h2>Mishearings</h2>
        <p>
          Whisper is good, but short commands across a room come out wrong in repeatable ways. &ldquo;Lamp&rdquo;
          arrived as &ldquo;map&rdquo;. &ldquo;Kitchen&rdquo; arrived as &ldquo;chicken&rdquo;, &ldquo;dining
          room&rdquo; as &ldquo;dying room&rdquo;, &ldquo;desk&rdquo; as &ldquo;dusk&rdquo;. &ldquo;Play my liked
          songs&rdquo; arrived as &ldquo;my light songs&rdquo; and once as &ldquo;like and subscribe&rdquo;.
        </p>
        <p>
          At first I fixed these one at a time as they annoyed me. Then I started logging every transcript to a file
          and put a small panel on the dashboard that shows the last few things Oba heard. That gave me a list to work
          through. For each suspected mishearing I tested whether the real system already handled it before adding
          an alias, so the list only holds fixes for failures I had seen.
        </p>
        <p>
          One rule: I never let one real room or device answer to another&apos;s name. &ldquo;Bedroom&rdquo; and
          &ldquo;bathroom&rdquo; sound alike, but turning off the wrong room with confidence is worse than Oba saying
          he did not understand.
        </p>

        <h2>A small model that has to share a graphics card</h2>
        <p>
          The bedroom laptop&apos;s card has 6 GB of memory, and Whisper already takes about 1 GB of it. That leaves
          room for a 4-billion-parameter model and nothing larger. I tried a 9-billion one: it spilled onto the
          processor and took up to 110 seconds to answer. A more heavily compressed 9-billion file still spilled, took
          5 to 13 seconds, and did no better on my test commands than the small one.
        </p>
        <p>
          A model that small gets things wrong if you hand it the whole house, so most of the work was cutting
          down what it sees. Every light has a set of nicknames (&ldquo;hanging lamp&rdquo;, &ldquo;pendant&rdquo;,
          &ldquo;big lights&rdquo;) so loose wording resolves before the model is involved. My own voice shortcuts are
          hidden from it, because it kept calling them with nonsense arguments. Spare bulbs, test scenes and the
          music player are hidden too; music goes through three small scripts it can call.
        </p>
        <p>
          I check it with a script that sends ten real commands, records the state of the lights before, compares the
          state after, and puts the lights back. The last two runs passed 7 of 8.
        </p>

        <h2>Talking back, and the Echo</h2>
        <p>
          Oba speaks with Kokoro, a small speech model, running on the living-room laptop. I listened to five of its
          voices and picked one.
        </p>
        <p>
          In the living room his replies come out of the Echo. The laptop sends the raw audio over the network to a
          short program on the Echo that plays it and accepts connections from the laptop only. The Echo&apos;s own
          microphone is no longer used; the laptop listens.
        </p>
        <p>
          Spotify on the Echo was the stubborn part. Spotify only lists a device as available if its app has been
          active recently, and on the Echo the app sits behind my dashboard and drops off the list. Music commands
          then quietly played on my desktop instead. Now, if the Echo is missing from the list, the laptop brings
          Spotify to the front for a moment, waits for it to register, starts the music there and puts the dashboard
          back. The remote link it uses for this drops whenever the Echo restarts, so the service reconnects it
          before each use.
        </p>

        <h2>Screens</h2>
        <p>
          The dashboard is one web page: clock, weather, shopping list, what is playing, and my own photos fading
          behind. The Echo shows it in a small full-screen app I wrote that reloads until Home Assistant answers.
        </p>
        <Figure
          src="/projects/home-system/oba-rise.png"
          alt="Four drawings of the same cartoon character in a row, each a little higher than the last: first only brown hair, then the top of a grey face, then two small eyes, then the whole face with two hands resting on the edge."
          width={1800}
          height={247}
          caption="Four of the fifteen frames I drew for Oba's entrance. The same frames are used on the Echo and in the pop-up on my desktop."
        />
        <p>
          The first version held Oba on screen for a fixed time, and he would duck out while I was still mid-sentence.
          Now a script watches whether the assistant is actually busy, about three times a second, and the page keeps
          him up until it is done.
        </p>
        <p>
          The same page runs on a TV mounted sideways. The TV gets a landscape signal over wireless HDMI, so a wrapper
          page turns the dashboard a quarter turn to make it read upright. A third version is for a CRT television: one
          large card at a time, kept clear of the edges the tube cuts off, with the card chosen in the Home Assistant app.
        </p>

        <h2>Light shows</h2>
        <p>
          I wanted presets that move: a fire, a sunset, a sweep of colour through the rooms. Home Assistant scripts
          could not do it. They send one command at a time through the bulb maker&apos;s cloud, so each bulb changed
          every few seconds.
        </p>
        <p>
          The show engine is a separate program on the laptop. It keeps one connection open to Home Assistant and
          gives every bulb its own loop. I measured what the bulbs would take: four to six updates a second for one
          brand and eight for the other. During a show each bulb changes two to four and a half times a second. A
          bulb never has two commands in the air at once. When I allowed that, the second sometimes landed first and
          the colour jumped backwards, so a late frame is dropped, not queued.
        </p>
        <LightMap />
        <p>
          To make effects travel, the engine needs to know where each bulb is. I drew the apartment in a floor-plan
          tool, placed every light, and the engine reads how far along the apartment each bulb is. In the Gatsby
          preset a gold searchlight crosses the apartment every nine seconds and the green ceiling lights pulse as it
          passes. In Sundown, each colour of a sunset starts in the living room and arrives in the bedroom last.
        </p>
        <p>
          There are six presets, and a seventh mode that is not a show. Sundown Live reads the real height of the sun
          every two minutes through dusk and sets the lights to match, from soft daylight to a deep red when the sun
          is eight degrees below the horizon.
        </p>
        <p>
          Some of the tuning only came from looking at the room. The three candle-shaped bulbs turn any green into a
          harsh lime, so in the mid-century preset they stay on the warm colours while the lamps go through teal and
          olive. A show pauses while Oba is listening and picks up afterwards. Bulbs switched off at the wall join the
          show when they come back.
        </p>

        <h2>Lights by hand</h2>
        <p>
          The other way to control the lights started as a joke about not wanting to walk to the switch. A webcam
          watches the living room. Raise a hand and the lights get brighter; lower it and they dim. Moving the hand
          left and right picks which light.
        </p>
        <figure>
          <div className="diagram">
            <Flow
              label="The path from hand to light: webcam, pose tracking, four numbers, brain, controller, Home Assistant."
              steps={[
                { name: "Webcam", note: "living room" },
                { name: "Pose tracking", note: "finds my hands" },
                { name: "Four numbers", note: "height, side, spread" },
                { name: "Brain", note: "my wiring" },
                { name: "Controller", note: "reads the outputs" },
                { name: "Home Assistant", note: "bulbs and plugs" },
              ]}
            />
          </div>
          <figcaption>The hand-control path. It runs about 15 times a second.</figcaption>
        </figure>
        <p>
          In between is a simulated spiking neural brain, built with FEAGI, the platform I work on at Neuraville.
          MediaPipe finds my body in the image and I reduce it to four numbers: the height of each hand, how far
          across the right hand is, and how far apart the hands are. Heights are measured against my torso so they
          read the same near or far from the camera. Each number lights one cell in a small grid of input neurons. On
          the output side there is one column of neurons per light. The wiring between them is done in the brain,
          not in code.
        </p>
        <p>
          The first problem was that lights would not turn off. The lowest level an output column can hold is 10%, so
          a light I dimmed all the way sat at 10% forever. I added a second set of output columns that is read only as
          on or off. Its lowest level means off, and brightness keeps its full range.
        </p>
        <p>
          The second was flicker. Pose tracking jitters from frame to frame, more so across a room, and the lights
          jittered with it. I put a One Euro filter on the tracked points, which smooths hard when the hand is still
          and lets go when it moves fast. Two smaller fixes went with it. When tracking drops out for a moment the
          last pose is held for 400 milliseconds, so a dropped frame no longer slams the lights dark. And a brightness
          level only changes once the hand is clearly past the boundary between two levels. With a hand resting near
          the bottom, that cut the level changes from about 111 to about 1 in 200 frames.
        </p>
        <p>
          The two plug-in lamps toggle: one gesture on, the same gesture off. The memory for that is in the brain
          too, as a latch made of seven small groups of neurons per lamp, two of which hold each other off so exactly
          one is active at a time.
        </p>
        <p>
          The same plugs also run two air conditioners, which are usually on. A controller that sets everything to
          off when it starts would cut them. So the plug controller will only switch a plug off if a gesture switched
          it on first. Starting it, or leaving it unwired, changes nothing.
        </p>
        <p>
          Hand control does brightness and on and off only, with no colour. I also wrote a version that feeds
          recognised gestures such as a fist or a thumbs up into the brain, and I have not wired that to anything.
        </p>

        <h2>What is not done</h2>
        <p>
          The wake word is the weakest part and needs more recordings from more places in the room. The language
          model is as large as the bedroom laptop can hold; a better one means moving it to the desktop or buying a
          card.
        </p>
        <p>
          One brand of bulb can fade between frames by itself, which would make the shows smoother. I wrote the
          integration for that and the bulbs accept the commands, but I have not confirmed by eye that the fade
          happens, so it is switched off.
        </p>
        <p>
          The bulbs themselves still go through their makers&apos; clouds, and so does Spotify. The listening, the
          understanding and the speaking do not. I have no footage of any of it yet, which is why this page is drawings and one
          screenshot.
        </p>
      </div>
    </main>
  );
}
