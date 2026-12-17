// Fixed performance cues cut from the same discoveries as the notebook.
// No player input, coordinates or private message goes to a speech service.
import { scenes, label } from './catalog.js'
const quote = (n) => scenes[n].split('"')[1]
function cuts(line, marks) {
  const start = [0, ...marks.map(([, at]) => line.indexOf(at))]
  if (start.some((v, i) => v < 0 || (i > 0 && v <= start[i - 1])))
    throw Error('Check the recording cue sheet for ' + line)
  return start.map((v, i) => [i ? marks[i - 1][0] : 0, line.slice(v, start[i + 1]).trim()])
}
const parts = {
  0: { end: 2.85 },
  3: { end: 4.86, delay: 1, clip: 'snuge', lines: [[0, quote(1300)]] },
  7: {
    end: 8.91,
    delay: 0.97,
    clip: 'bilge',
    lines: cuts(quote(1301).replace('factory- guaranteed', 'factory-guaranteed'), [
      [1.4, 'Avoid worry'],
      [3.51, 'Buy the'],
    ]),
  },
  13: {
    end: 8.39,
    delay: 1.23,
    clip: 'moolkoo',
    lines: cuts(quote(1304).replace(/aaaa.+$/, 'Aaaah!'), [
      [1, 'the grinfrazzitz'],
      [3, "It's --"],
      [4.94, "It's -- A"],
    ]),
  },
  24: { end: 3.11, delay: 1.23, clip: 'rommus', lines: [[0, quote(1306)]] },
  25: { end: 5.03, delay: 1.37, clip: 'ruckus', lines: cuts(quote(1307), [[1.41, "there's inheritance"]]) },
  26: { end: 5.87 },
  33: { end: 5.43 },
  39: {
    end: 20.25,
    clip: 'kwish',
    delay: 1.05,
    lines: scenes[1305]
      .split(': ')
      .at(-1)
      .split(' ')
      .reduce((acc, d, i) => {
        if (i % 7 === 0) acc.push([acc.length * 4.8, d])
        else acc.at(-1)[1] += ' ' + d
        return acc
      }, []),
  },
  41: {
    end: 26.91,
    delay: 1.36,
    clip: 'quorum',
    lines: cuts(quote(1309), [
      [3.21, 'Are your friends'],
      [7.02, 'Consider investing'],
      [10.14, 'the subspace'],
      [14.12, 'with the exclusive'],
      [17.1, 'Buy one'],
      [19.02, 'and Klong'],
      [21.29, 'a flatspace'],
    ]),
  },
  45: {
    end: 10.78,
    delay: 1.78,
    clip: 'wapple',
    lines: cuts(scenes[1310].split('singing: ')[1].split(' The singing')[0], [
      [1.76, 'Stumble I'],
      [3.7, 'Then to find'],
      [5.72, 'South but one'],
    ]),
  },
  53: {
    end: 7.86,
    delay: 1.57,
    clip: 'drivel',
    lines: scenes[1312].match(/[A-Z]{8,}!/g).map((w, i) => [i * 1.9, w]),
  },
  66: {
    end: 15.61,
    clip: 'snaack',
    delay: 1.04,
    lines: cuts(quote(1318), [
      [3.46, 'West again'],
      [6.93, 'Step two!'],
      [10.5, 'For three'],
    ]),
  },
}
const audible = new Set([7, 13, 25, 33, 45])
export function outcome(k) {
  if (!Object.hasOwn(parts, k)) return
  return { ...parts[k], name: label(k) }
}
export const publicEffect = (k) => audible.has(k)
export const recordings = Object.values(parts).flatMap((r) => (r.clip ? [r.clip] : []))
