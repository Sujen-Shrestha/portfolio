# Painting prompts

Paste each prompt into Gemini or ChatGPT, one at a time and in the same chat so the characters stay alike.
Save the pictures in one folder as `menu.png`, `pokhara.png`, `busted.png`, `wreck.png`, `first.png`, `middle.png`, `last.png` and one per map, then run
`python3 tools/sprites/paint.py <that folder>`. It crops, shrinks and installs whichever ones it finds.
The small portraits on the results screen are cut from `menu` and `busted`; if you repaint those, adjust `FACES` in `paint.py`.
Titles are drawn by the game, so keep the pictures free of writing, and keep the bottom fifth calm.

**Style (start every prompt with this)**
Original hand-painted 1990s video game box-art caricature, airbrushed gouache look, thick ink outlines, exaggerated big heads and huge toothy grins, gritty and funny, saturated sunset palette of purple, magenta, orange and marigold, dramatic low camera, dusty film grain, Nepali truck-art accents. Wide 16:10 landscape. No text, no letters, no logos, no watermark, no blood, no real people, no existing game characters.

**menu**: A rowdy gang of seven Nepali street racers crowds the frame at a roadside tea stall at dusk, around a carrom board with two steaming glasses of chiya. A bandana-wearing bruiser with a curled moustache and a gold tooth; a huge bald man with a gold chain; a wiry grandfather in a Dhaka topi with a missing tooth; a cheeky tea-seller woman with two braids; a cheerful woman with a steamer of momos; a film hero in sunglasses with a pompadour; a furry white yeti in a leather collar. A painted Nepali truck behind them, Machhapuchhre (the fishtail peak) beyond.

**pokhara**: Two of those racers lean their motorbikes hard round a lakeside bend straight at the viewer, headlights blazing, dust flying. Phewa Lake with painted wooden boats and the Tal Barahi island temple on the left, Machhapuchhre glowing above its reflection, prayer flags, a paraglider, a tea shop on the right.

**busted**: Night, red and blue police light from both sides. A stern Nepali traffic officer with a thick moustache, white helmet and light blue shirt grips a grinning, sweating young racer in a red helmet by the collar, wagging a finger. The racer holds up empty wrists. Striped road barriers behind them, a second officer writing a ticket, a curious cow looking on.

**wreck**: A young racer in a dented red helmet, plasters on the face, clutches their head and wails beside a smoking heap of a red motorbike with a wheel rolling away and springs popping out. Behind, three rival racers laugh and point from a tea stall while a goat chews the seat. Mountain highway at dusk.

## Finish screens

The hero is always the same young racer: red helmet pushed up, blue jacket with an orange sun on the chest, red motorbike.

**first** (1st place): The young racer in a blue jacket with an orange sun on the chest, red helmet pushed up on the head, stands on the seat of a dusty red motorbike, roaring with joy, holding a huge dented brass trophy overhead. Marigold garlands pile up to the chin, red tika smeared on the forehead, banknotes and flower petals raining down. A cheering crowd in Dhaka topis beats madal drums; the bandana bruiser with the curled moustache sulks with folded arms and the white yeti claps. Golden sunset behind Machhapuchhre, prayer flags, low heroic camera.

**middle** (2nd to 5th place): The same young racer in the blue jacket and pushed-up red helmet sits sideways on the scratched red motorbike at a roadside tea stall, shrugging with a crooked, half-proud grin, one plaster on the cheek, holding a steaming glass of chiya in one hand and a tiny, bent tin cup trophy in the other. The wiry grandfather in a Dhaka topi pats the racer's shoulder, the cheeky tea-seller with two braids holds out the bill, and the winner is carried away by a crowd in the far background. Warm dusk light, mountains behind.

**last** (6th to 8th place): Night has fallen. The same young racer in the torn blue jacket and dented red helmet, covered in dust and leaves, pushes a wheezing, smoking red motorbike with a flat tyre up to a deserted finish line. A bored stray dog yawns, an old man sweeps up marigold petals, a cow chews the fallen finish ribbon, and a grandmother with a walking stick strolls past the racer, laughing. The seven rivals snore around an empty carrom board at a closed tea stall. One flickering street lamp, cold purple light, a lonely moon over the mountains.

## Places

Shown while a map loads and on its card in the map screen. Until a painting arrives, a still from the game stands in (`stills.mjs`).
Start each with the style paragraph above. Vehicles and bikes must carry no badges, brand names or number plates.

**kathmandu**: Four racers squeeze their motorbikes nose to tail through a jammed Kathmandu street at dusty dusk, straight at the viewer, one kicking off the side of a packed blue and white microbus while its conductor hangs out of the door yelling. Old brick Newari houses with carved wooden windows lean in on both sides, a crazy tangle of black electric wires overhead, the great white Boudhanath stupa with its painted eyes and prayer flags glowing behind, a cow sitting calmly in the middle of the traffic, brick-orange haze and headlights.

**prithvi**: Two racers fight side by side at full speed along a narrow gorge highway, one swinging a chain, as a huge painted Nepali truck covered in flowers, eyes and tassels bears down on them with its horn blaring. Far below on the left the green Trishuli river foams between boulders, a swaying suspension footbridge with prayer flags and a goat crossing it, steep green hills, a stall of fried fish hanging in rows on the right, late golden sun.

**mustang**: Three racers with scarves over their mouths battle a howling side wind on a gravel road, bikes leaning hard, stones and dust flying, one losing their hat. Towering ochre and red cliffs full of ancient caves, a white and red walled town with a monastery, a row of chortens, torn prayer flags stretched flat by the wind, a shaggy unimpressed yak in the road, huge snow peaks under a deep blue sky.

**chitwan**: Racers burst out of thick golden morning fog on a dead straight road between yellow mustard fields, eyes popping and brakes screaming, because an enormous one-horned rhinoceros stands across the road chewing grass and not caring at all, a white egret on its back. A tall sal forest and a wooden watchtower fade into the mist, a decorated elephant and its rider look on, painted mud houses with thatched roofs at the side.

**sindhuli**: A dizzy view down a mountainside stacked with hairpin bends, racers leaning so low that sparks fly from their footpegs, one wobbling at the very edge of the cliff with arms waving. An overloaded jeep with passengers and chickens on the roof squeezes round the inside. Bright green terraced hills, clouds lying in the valleys below, an old stone hill fort with two red pennants on the ridge above, stormy pink and orange evening light.
