// Curatorial notes for the local design survey. Never imported by server.js.
// Routes, pickup lists and the text of inscriptions are read from the archive.
const notes = {
  0: 'Look north through the two gate towers. The open arch frames the south reception walk. A silver gwingus invites the first experiment.',
  1: 'Frame the west gate between the shuttle and cargo. The three blue curtains show where the tarmac ends. Two approaches from outside cross the field in one direction.',
  2: 'The north entrance looks south between two pylons. The roofline and banners should appear long before a visitor reaches the arch.',
  3: 'Follow the morning light beneath the teal arch to the west desk. Leave the full length of that street open.',
  7: 'Read the wall from left to right. The barred circle, converging arrows and dark star field are three distinct groups. Inspection saves their description.',
  24: 'A brass plaque catches the light on the south wall. The encrypted inscription is legible on inspection. It is not translated for the player.',
  48: 'The small, tilted stone has a bare crown. Its inscription belongs with the stones much farther into the forest.',
  64: 'The record gives only a feeling of cold. Frost rises from low bands of mist. There is no machine or collectible here.',
  68: 'Part the underbrush visually around a polished hemisphere. Its reflection follows the viewer and the examination mentions a sound within.',
  77: 'Look for a white X under the moss. Standing on the blue plate records a vision about a craft and the way its tables are arranged.',
  86: 'The original cylinder is short, green and unmarked. Keep the grass below its rim and resist adding a control.',
  104: 'The most overgrown of four dark idols. A voice nearby may elicit a verse. Humming sustains the attempt. Keep the verse out of the room description.',
  108: 'A bent spout and circulating blue fluid distinguish the freenish from the distant waterwheel. Drinking changes the flow for a minute.',
  109: 'A tilted head helps distinguish this voice. On a response the words reach only the people beside the statue.',
  113: 'Look across the raised paths at the next statue. Each idol has a fifth hanging arm and a mouth that catches light.',
  116: 'The quiet end of the statue group has a bowed head. The voice here adds another relationship between the numbers.',
  137: 'The storm breaks. Turbulent coloured currents converge on a dark centre. The thin gold corona identifies a relative of the other two fields.',
  152: 'Three black globes rise and fall on flexible silver stalks above a leathery mass. Their motion is the discovery.',
  164: 'A small flare on the actual city pinnacle shines through the trees to the west. No destination label accompanies it.',
  172: 'The crooked stone branches to the northeast. Its orientation is fixed in world coordinates as the camera turns.',
  177: 'A small glint shifts in the heat above the western horizon. The mesa and the silhouette below give it scale.',
  193: 'A red ring lies inside a white disc on the pedestal. Touch wakes the voice and the column of red fire. The distant wall box shares that state.',
  202: 'Twelve tufts repeat around the tilted saucer at thirty degree intervals. A player can study their shape without being handed a button sequence.',
  238: 'The source describes a limp green creature. This adaptation hides it in moving roots until freed. An empty cradle persists after rescue.',
  251: 'The rain lightens to a drizzle. A gauzy curtain of light inside the gold rim identifies the first of the three ring transformations.',
  262: 'The second saucer carries alien writing on its rim. Inspect to copy it exactly. The other wreck uses a different visual language.',
  284: 'Beyond the rain, bright currents sweep through a small field suspended above the ground. Flecks catch the eye from the path.',
  285: 'A striped canopy and paired lamps draw attention to the writing on the wide purple desk. The south gate remains visible on the way out.',
  286: 'The transition between port and city keeps the sphere and runway on one axis. This is also the start of the roaming gwirg patrol.',
  287: 'The suspended sign changes with the osmotic. The machine is visible through the entrance to the south.',
  288: 'Faded cloth and scattered papers distinguish the old desk from the staffed-looking south reception. The west road runs clear to the gate.',
  289: 'Bands of luminous diamonds wash across the walls, leaving the exit lines open.',
  290: 'The transporter may appear on the west wall. The hexagonal cutout and boarding portal show different states.',
  291: 'A mongoo starts a shared word. The wall reveals only letters actually uncovered. Guesses are shouted and can be heard in company.',
  292: 'Follow dirt around the dogleg. The trail bends west to a second, dirtier room.',
  293: 'Oval openings frame the lift. Cab, floor selector and waiting state are shared by all three landings.',
  294: 'The worn map has only a little red mark and a scrap of lettering left. Inspection records exactly what survived.',
  295: 'Each of the four cases can be tapped. The collection is scenery, so no pickup labels compete with loose parts.',
  296: 'The 50-foot pearl hangs over the walkway. Its lower edge clears the pilot. Look up to see the rings and open ribs of the atrium.',
  297: 'Low purple gates and flower beds border the little court. The pearl is visible through the southern entrance.',
  298: 'The seven lights make a figure eight. A gwingus starts a round and the last three positions govern the result of a slap.',
  299: 'The osmotic hovers low over reflected blue light. A thin discharge picks out the east seam. Opening this wall also changes the corridor on the other side.',
  300: 'A line of low lamps frames the black tower. The pink garden gives the return walk a different silhouette.',
  301: 'A dark shaft rises out of sight. A brief lift window opens when the correct carried object is used here.',
  302: 'A field of tiny lights surrounds the player. Concentration changes the colour and the state of a distant panel. Timing matters.',
  303: 'The tall pipes frame the moving air. Listening records one of ten original messages. The hall also responds to the dome.',
  304: 'The west wall shares the ozone seal. Its central seam opens without a change of place.',
  305: 'A recently cleaned floor and suspended lamps lead to the large east opening. The lock in the neighbouring machine can change that opening.',
  306: 'The numbered dish shows the last spin and keeps the alternating wedges readable. The outcome is authoritative for all witnesses.',
  307: 'The central cage and its lights reveal when the lock engages. Check what you carry before operating it.',
  308: 'Taps on any table reveal the descriptions. The large opening to the north changes with the neighbouring lock.',
  309: 'A band of violet light runs down the long approach. Look south to see the middle spark chamber through its actual door.',
  310: 'The western dance floor uses amber. The other two indicators track people in the adjacent chambers.',
  311: 'An ice blue floor marks the centre of the three. The portals on either side remain visible as the dancers charge the rooms.',
  312: 'The eastern chamber uses lilac. Activity, people present and the latched result are separate signals.',
  313: 'The floor shines gold behind a screen of blue bars. A single ramp leads east onto deep carpet.',
  314: 'A soft, patterned carpet and suspended chimes slow the transition between the gold platform and the observation chamber.',
  315: 'Three stars stand out against the field. Look closely for communication between them. The west ramp must remain clear.',
  316: 'A second lift throat links this level to the black tower. The restricted entrance sign is part of the scene.',
  317: 'A tube crosses the machines overhead from north to south. Its route points into the little chrome chamber.',
  318: 'Four independent lamps report the other systems. Speak here to reach the other operators. The sixteen possible lamp descriptions come from the archive.',
  319: 'A single weighing pad lies beneath the machinery. The transfer depends on the person on it and exactly what they hold.',
  320: 'The golden hopper, its slot and the nearby console respond together. The receiver changes when a ring is seated.',
  321: 'A red console button, two lamps and a row of ticks report the laboratory state. Power is a separate action after the globes light.',
  322: 'Five physical controls repeat the same colours and shapes as their touch controls. Keep the order of the solution off both panels.',
  323: 'Look up to check how many globes are actually on. Their state is shared with the adjacent laboratory instruments.',
  324: 'The metallic desk reflects the glow of the nearby experiment, visible down the long corridor.',
  325: 'The gold reflection to the south comes from the entrance desk. The arcade has no dividing wall between these four sections.',
  326: 'Continue the ribs at the same pitch and height across the boundary. The uninterrupted perspective carries the direction clue.',
  327: 'Repeat the neutral corridor here. A view through it is more useful than an extra landmark.',
  328: 'Coloured light leaks into the north end. It belongs to the moving sculpture visible down the corridor.',
  329: 'Interlocking light trails rotate in the open space. Their motion is visible through the approach.',
  330: 'The east wall holds the transporter opening. The cradle and lettering follow the cabin when it changes stations.',
  331: 'The wheels, hopper and golden scales expose the shape of the granfalloon. Try a part and inspect the result.',
  332: 'A large screen faces rows of seats. Each show has four public frames. Only people watching here receive those frames in their notes.',
  333: 'The cartridge slot and three horizontal bars link the machine to the screen next door. The operator can start a show without seeing the film.',
  334: 'Pale fog and light replace solid architecture. The passage here is exceptional. An emergency return is available.',
  335: 'Dirt and a low ceiling distinguish the middle landing. The lift is on the west side of this east–west passage.',
  336: 'The hall starts dark. The switch is the brightest point. Light reveals the orange corona, pulleys, purple machine and chute for all visitors.',
  337: 'Warm globules follow the nearest point of attention. A particular base material reacts on entry.',
  338: 'The strange light overhead sweeps the floor. Check your pack on arrival.',
  339: 'Twin stripes carry the north and south axis through this junction. A break in the ribs frames the branch to the east.',
  340: 'The third lift stands at the end of a dirty north–south passage. The trail points north to the machinery.',
  341: 'Look past the observation rail into the coils. Power should be legible from both sides of the threshold.',
  342: 'Four groups of winding crystal tubes flank the route. Current travels through them when the console is active.',
  343: 'The large hopper is visible from the coil hall. The state of its charge is shared with the control console.',
  344: 'Fifteen desks fill the room in three columns. All can be inspected. A clear path remains along both axes.',
  345: 'The console reports charge and power separately. Watch the gauges after someone feeds the distant hopper.',
  346: 'The north portal opens when the shared egg is here. The cab has two other destinations.',
  347: 'Coloured trails dance on the ceiling and echo faintly on the floor. Keep all four exits open.',
  348: 'A band of brass ends at the blank eastern wall. The portal to the west remains visible.',
  349: 'The box face and the mist belong to separate effects. Its release depends on what has happened at a distant pedestal.',
  350: 'White mist and drifting sparks soften the wall line. The floor is still continuous through both portals.',
  351: 'The egg has a waist-high token slot. The exit faces the actual wall of the current docking site.',
  352: 'Three stars echo the observation chamber. A private coordinate entry and a link to the operator replace the archive’s diagnostic placeholder.',
}

const direction = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest']
export function guide(r, record) {
  if (notes[r.id]) return notes[r.id]
  if (r.stone !== undefined)
    return (
      (r.id === 218
        ? 'This monolith stands upright among the vines.'
        : 'The grey stone tilts out from under living vines.') +
      ' The face of marker ' +
      (r.stone + 1) +
      ' is clear of the foliage. Reading it saves the verse in the notebook.'
    )
  if (r.cue) {
    const d = direction[r.cue.heading]
    switch (r.cue.type) {
      case 'bells':
        return (
          'The city can be heard to the ' +
          d +
          '. The direction matters here. Trees still interrupt the view and there is no route marker.'
        )
      case 'rain':
        return (
          'Rain approaches from the ' +
          d +
          '. A darker bank of cloud gathers over that path while the clearing stays dry.'
        )
      case 'vista':
        return (
          'Open the canopy toward the ' +
          d +
          ' so the skyline can be seen from the high ground. The player still needs to choose a way down.'
        )
      case 'glint':
        return 'A glint in the ' + d + ' gives a glimpse of the distant city. Keep the path under cover.'
    }
  }
  const n = Number(r.message.slice(3))
  if (n >= 104 && n <= 111) {
    return n < 108
      ? 'Keep the path clear along the foot of the wall. The masonry on the ' +
          record.at.split(' ').at(-1) +
          ' side gives the only reliable bearing here.'
      : 'The wall turns at its ' +
          record.at.split(' ').at(-5) +
          ' corner. The walkway follows both sides, with a view back into the forest.'
  }
  if (n === 160)
    return 'Wind drives rain across the trail. Low visibility obscures the next clearing, so the near edge of the trail and the landing need to stay clear.'
  if (n !== 120) throw Error('Unreviewed room ' + r.id)
  const loop = Object.values(r.exits).includes(r.id)
  const raised = Object.values(r.roads).filter((road) => road.curve).length
  const pick = record.objects.some((k) => k < 5)
  return (
    (loop
      ? 'At least one path winds back to this clearing. The raised trail returns on foot.'
      : raised
        ? 'Pale timber marks the raised path' +
          (raised > 1 ? 's' : '') +
          ' through the canopy. The turns follow the original maze.'
        : 'Ground paths branch through the trees. The archive deliberately repeats the same jungle description.') +
    ' ' +
    (pick
      ? 'Leave a patch of open ground and a small glimmer for the loose part.'
      : 'Let the plants and the terrain distinguish this quiet stretch. There is no new clue to mark.')
  )
}
