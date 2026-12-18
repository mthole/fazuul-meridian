# Fazuul · Meridian game audio

The music and voice recordings in `meridian.pack` were created with [ElevenLabs](https://elevenlabs.io/) for Fazuul · Meridian. These terms apply only to the recordings.

## Use with the game

You may play, copy, host and distribute these recordings as part of Fazuul · Meridian, including forks and modified versions of the game. You may adapt them for use in the game. Keep this notice with any copy of the game that includes the recordings.

The recordings are for use with Fazuul · Meridian only. This permission does not cover standalone soundtrack releases, sample libraries, resale of the audio, licensing tracks to others or use in unrelated games or media. Rights that apply independently of this permission are unaffected.

## What this notice covers

The [AGPLv3](../../../LICENSE) terms for the program, including the audio player and packing tool, are unchanged. This notice adds no restrictions to the game code, underlying dialogue, puzzle text or other material licensed separately. See [credits](../../../NOTICE.md) and the [ElevenLabs Music Terms](https://elevenlabs.io/music-terms).

## Replacing the audio in a fork

Only `meridian.pack` holds recordings. The server sends individual cues when the game needs them. No external audio service, credentials or extra volume is required.

To use your own recordings, run the following from `resort/field` with your seven MP3 scores at the input root and your 78 spoken cues in its `voice/` folder. The `cues` export in `audio/pack.js` lists the filenames. Match the dialogue timing in `outcomes.js` and the room and cinema voice durations in `public/speech.js`. The `pilot0` and `pilot1` clips are two performances of the six fixed lines in `asides`. Adjust their playback trims in `innerVoices` to match replacement takes. The game applies stereo reflections and position changes at playback.

```sh
node audio/pack.js /path/to/replacement-clips new.pack
```

Replace `audio/meridian.pack` with your new file, update the recording credits and terms for your material, and restart the server.
