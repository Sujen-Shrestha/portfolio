# Painting prompts

Paste each prompt into Gemini or ChatGPT, one at a time and in the same chat so the characters stay alike.
Save the pictures in one folder as `menu.png`, `pokhara.png`, `busted.png` and `wreck.png`, then run
`python3 tools/sprites/paint.py <that folder>`. It crops, shrinks and installs whichever ones it finds.
The small portraits on the results screen are cut from `menu` and `busted`; if you repaint those, adjust `FACES` in `paint.py`.
Titles are drawn by the game, so keep the pictures free of writing, and keep the bottom fifth calm.

**Style (start every prompt with this)**
Original hand-painted 1990s video game box-art caricature, airbrushed gouache look, thick ink outlines, exaggerated big heads and huge toothy grins, gritty and funny, saturated sunset palette of purple, magenta, orange and marigold, dramatic low camera, dusty film grain, Nepali truck-art accents. Wide 16:10 landscape. No text, no letters, no logos, no watermark, no blood, no real people, no existing game characters.

**menu**: A rowdy gang of seven Nepali street racers crowds the frame at a roadside tea stall at dusk, around a carrom board with two steaming glasses of chiya. A bandana-wearing bruiser with a curled moustache and a gold tooth; a huge bald man with a gold chain; a wiry grandfather in a Dhaka topi with a missing tooth; a cheeky tea-seller woman with two braids; a cheerful woman with a steamer of momos; a film hero in sunglasses with a pompadour; a furry white yeti in a leather collar. A painted Nepali truck behind them, Machhapuchhre (the fishtail peak) beyond.

**pokhara**: Two of those racers lean their motorbikes hard round a lakeside bend straight at the viewer, headlights blazing, dust flying. Phewa Lake with painted wooden boats and the Tal Barahi island temple on the left, Machhapuchhre glowing above its reflection, prayer flags, a paraglider, a tea shop on the right.

**busted**: Night, red and blue police light from both sides. A stern Nepali traffic officer with a thick moustache, white helmet and light blue shirt grips a grinning, sweating young racer in a red helmet by the collar, wagging a finger. The racer holds up empty wrists. Striped road barriers behind them, a second officer writing a ticket, a curious cow looking on.

**wreck**: A young racer in a dented red helmet, plasters on the face, clutches their head and wails beside a smoking heap of a red motorbike with a wheel rolling away and springs popping out. Behind, three rival racers laugh and point from a tea stall while a goat chews the seat. Mountain highway at dusk.
