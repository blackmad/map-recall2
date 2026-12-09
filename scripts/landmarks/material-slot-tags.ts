/** Lane blocks-dejong-lairesse-20261209: H.L. de Jong's 1923 De Lairessestraat row (ordekaart 10164), one palette for both
 * parts, read off the 2024 leaf-off and 2025 crops (warm brown brick with purple headers, cream attic piers, white trim). */
const DEJONG_LAIRESSE_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#86634b', why: 'the warm brown brick of the fronts, stairs, cheeks and chimneys'},
  stone: {slot: 'stucco', measured: '#ece9df', why: 'palette name only: the white band course, ledges, eaves, canopies, pilasters, oriels and dormers'},
  frame: {slot: 'frame', measured: '#ece9df', why: 'the white window and door frames'},
  ochre: {slot: 'stucco', measured: '#e0d6bc', why: 'palette name only: the cream voussoirs of the pointed portals'},
  bronze: {slot: 'stucco', measured: '#cbb98d', why: 'palette name only: the cream attic band between the attic lights'},
  red: {slot: 'door', measured: '#5e3a26', why: 'the varnished wooden front doors'},
  green: {slot: 'door', measured: '#38473c', why: 'the dark green portal and basement doors'},
  slate: {slot: 'roofTile', measured: '#b0573b', why: 'palette name only: the red-orange pantile roofs'},
  glass: {slot: 'glass', why: 'window glass'},
  dark: {slot: 'glass', measured: '#2e2d2b', why: 'the dark backs of the basement grilles'},
  greyBrick: {slot: 'brick', measured: '#3a3735', why: 'palette name only: the dark glazed brick plinth'},
  copper: {slot: 'paint', measured: '#2a2a28', why: 'palette name only: the black iron railings of the landings'},
  pink: {slot: 'bitumen', measured: '#4a4846', why: 'palette name only: the flat roofs behind the pantile fronts'},
  blue: {slot: 'stucco', measured: '#3f4d5c', why: 'palette name only: the dark blue-grey paint of Lassusstraat 9'},
};
/** Lane blocks-lammers-amsteldijk-20261209: Th.J. Lammers' 1921-23 Amsteldijk row (ordekaart 11070), one palette for both
 * parts. The 2025 crops carry a cyan cast (white frames #d5f9f9; the yellow-brown brick between the windows #7c8178 / #8d8a77, the
 * red ground storey #8e796c); hues taken at the frames' white balance. The first in-game frame read the yellow-brown a shade
 * dark and brown and the red ground storey too bright: brick lifted from #7f6f58, red brick dulled from #85503f. */
const LAMMERS_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#857659', why: 'the yellow-brown brick of the upper storeys, the bays and the piers'},
  greyBrick: {slot: 'brick', measured: '#7c4a3c', why: 'the red brick of the ground storey, the stairs and the four-storey corner panden'},
  bronze: {slot: 'brick', measured: '#a04a33', why: 'the toothed red brick frieze under the roof of the stair modules'},
  frame: {slot: 'frame', measured: '#e4e4dc', why: 'the white window and door frames'},
  stone: {slot: 'stucco', measured: '#c9c0a6', why: 'the stone piers, lintels and consoles of the bay modules, the shield-light sills'},
  concrete: {slot: 'stucco', measured: '#6f6a60', why: 'the solid concrete balcony parapets and their corbels'},
  red: {slot: 'door', measured: '#5e3220', why: 'the varnished wooden front doors'},
  slate: {slot: 'bitumen', measured: '#4f4d4b', why: 'the flat roofs'},
  glass: {slot: 'glass', why: 'window glass'},
  dark: {slot: 'paint', measured: '#2b2a28', why: 'dark details'},
};
/** Lane blocks-loogman-amstelkade-20261209: G.A.M. Loogman's 1923 housing round the Amstelkade / Slingerbeekstraat /
 * Churchill-laan / Maasstraat block (ordekaart 11133), one palette for the four parts. The 2025 crops carry a strong cyan cast
 * (Amstelkade w02-347 brick between the windows #7c8489 / #757b7e); the hue is taken off the 2019 crop (w03-258 #5c4d40 /
 * #655c4c upper, #4e483e ground storey) at the 2025 crops' lightness, greyed after the first in-game frame read it red-brown
 * beside the grey-brown photos (Churchill-laan w01-185 in sun: upper #aaa595, ground storey #8b9084). */
const LOOGMAN_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#75675e', why: 'the grey-brown brick of the upper storeys, the bays and the balcony boxes'},
  greyBrick: {slot: 'brick', measured: '#6b685e', why: 'the greyer, yellower brick of the ground storey (w03-258 #4e483e under #5c4d40)'},
  bronze: {slot: 'brick', measured: '#4e4239', why: 'the dark brick course over the ground storey'},
  frame: {slot: 'frame', measured: '#ddd7b8', why: 'the cream window and door frames and the boarded panels in the window groups'},
  stone: {slot: 'stucco', measured: '#dcd8c6', why: 'the cream eaves soffits, fascias and struts, the box caps'},
  concrete: {slot: 'stucco', measured: '#cfccc2', why: 'the concrete canopies over the Slingerbeekstraat door pairs and the Maasstraat shop canopies'},
  red: {slot: 'door', measured: '#6b3528', why: 'the brown-red front doors'},
  slate: {slot: 'bitumen', measured: '#4f4d4b', why: 'the flat roofs'},
  glass: {slot: 'glass', why: 'window glass'},
  dark: {slot: 'paint', measured: '#2b2a28', why: 'the dark shop-front frames and awning arms'},
  copper: {slot: 'paint', measured: '#a8463c', why: 'the red shop awning on the Maasstraat'},
};
/** Lane blocks-staalk-hoofdweg-20261209: M. Staal-Kropholler's 1927 Orteliusstraat housing (ordekaart 14935 and 14936), one
 * palette for the four pieces. Brick read off the 2025 crops between the bays: diffuse #7b6152 / #6a584a, sunlit #98745c; drawn a
 * shade under the diffuse reading as the other block lanes (their in-game frames read light). */
const STAALK_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#735648', why: 'the red-brown brick of the fronts and bays (diffuse #7b6152 / #6a584a, sunlit #98745c)'},
  greyBrick: {slot: 'brick', measured: '#5c4438', why: 'the roof-light flues and the dark plinth course of the Jan van Galenstraat shops'},
  frame: {slot: 'frame', measured: '#ebe8de', why: 'the white window and door frames'},
  concrete: {slot: 'paint', measured: '#e8e6de', why: 'the white bay soffits, door lintels, cafe fascias and the shop canopy'},
  stone: {slot: 'stone', measured: '#9a968e', why: 'the grey plinth under the bays'},
  green: {slot: 'door', measured: '#2f3d36', why: 'the dark-green front doors, four to a group'},
  ochre: {slot: 'roofTile', measured: '#a4553a', why: 'the red pantile coping on the parapets and the bay tops'},
  slate: {slot: 'bitumen', measured: '#4e4b49', why: 'the flat roofs behind the parapet and the roof lights over the bay corners'},
  glass: {slot: 'glass', why: 'window glass'},
  dark: {slot: 'paint', measured: '#2a2826', why: 'the black tiled shop base of the Jan van Galenstraat head and its black doors'},
};
/** Lane blocks-gratama-apollo-20261209: J. Gratama's 1926 villa park on the Apollolaan and Mozartkade (ordekaart 10365), one
 * palette for both parts. The 2025 crops are deep in tree shade (pier readings #21211a-#4e5357); the brick is drawn as the
 * dark purple-brown of the sunlit stretches, checked on the in-game frame. */
const GRATAMA_APOLLO_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#534240', why: 'the dark purple-brown brick (shaded crops #21211a-#4e5357; sunlit drawn a shade lighter)'},
  frame: {slot: 'frame', measured: '#ebe9e0', why: 'the white window and door frames'},
  concrete: {slot: 'paint', measured: '#e6e4dc', why: 'the white boxed eaves, sill course, lintels, wall-dormer boarding and gable bargeboards'},
  ochre: {slot: 'roofTile', measured: '#9c5a3e', why: 'palette name only: the red pantiles (sunlit roof patches on gratama-apollolaan w02-231)'},
  slate: {slot: 'bitumen', measured: '#4a4846', why: 'palette name only: the flat roof decks over the dormers'},
  green: {slot: 'door', measured: '#2c3430', why: 'palette name only: the dark garage doors'},
  glass: {slot: 'glass', why: 'window glass'},
  dark: {slot: 'paint', measured: '#2a2826', why: 'the dark depth of the openings'},
};
/** Lane blocks-versteeg-bourbon-20261208: G. Versteeg's 1937 Bos en Lommer housing (ordekaart 14865), one palette for the
 * four parts. Brick read off the overcast 2025 brief crops: bn w01-134 #7a7168 / #716a5b, bz w02-78 #6a5a4b, cn w02-314 #6a625a,
 * cz w02-314 #726459 (between the windows); drawn as the grey-brown between, matching Vorkink's #75685b across the street. */
const VERSTEEG_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#6c5d52', why: 'the grey-brown brick (bn w01-134 #716a5b, bz w02-78 #6a5a4b, cz w02-314 #726459, overcast)'},
  frame: {slot: 'frame', measured: '#d6d6ce', why: 'the pale grey window and door frames'},
  red: {slot: 'door', measured: '#8a2f2b', why: 'the red portiek doors and the row-house doors (bn w01-134)'},
  stone: {slot: 'paint', measured: '#9a9c98', why: 'the grey metal stair-bay mullions, door side panels and downpipes'},
  concrete: {slot: 'paint', measured: '#c4c0b6', why: 'the door canopies, window sills and gallery decks'},
  pink: {slot: 'paint', measured: '#d9dad2', why: 'palette name only: the pale eaves fascia and the gutter board of the row (bn w01-134)'},
  bronze: {slot: 'paint', measured: '#4f4139', why: 'the dark boarded eaves soffit seen from below (bn w01-134 #5b4c44)'},
  slate: {slot: 'bitumen', measured: '#4b4a48', why: 'palette name only: the flat roofs'},
  ochre: {slot: 'roofTile', measured: '#6f6560', why: 'the grey-brown pantile hipped roof of the one-storey row (cz w03-224)'},
  blue: {slot: 'paint', measured: '#8c918f', why: 'the grey gallery balustrades on the court sides (cz w03-224, behind the row)'},
  glass: {slot: 'glass', why: 'window glass'},
};
/** Lane blocks-kramer-gibraltar-20261209: P.L. Kramer's 1937 Bos en Lommer housing (ordekaart 14862), one palette for the four
 * parts. Read off the overcast 2025-09-26 brief crops between the windows: lw w03-179 #7c5b4e, sb w05-179 #7f5d50 / #745749;
 * drawn a shade darker (the block lanes' in-game frames read light and red). Pantile lw w03-179 #8b5c58, sb #8b6664. */
const KRAMER_GIBRALTAR_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#6e5145', why: 'the red-brown brick (lw w03-179 #7c5b4e, sb w05-179 #745749, overcast)'},
  frame: {slot: 'frame', measured: '#e6e3d8', why: 'the white window and door frames'},
  green: {slot: 'door', measured: '#33413a', why: 'the dark green portiek doors (sb w05-179 #46463d in shade)'},
  stone: {slot: 'stone', measured: '#a29a8e', why: 'the pale stone door jambs and plinth (sb w05-179 #928a80)'},
  bronze: {slot: 'brick', measured: '#5a3a30', why: 'the dark brick hoods of upright courses over the portieken'},
  pink: {slot: 'paint', measured: '#e8e6de', why: 'palette name only: the white gutter, sills, dormers and balcony parapets (#f0f0ec)'},
  red: {slot: 'brick', measured: '#a4604f', why: 'the orange-red header course under the gutter (sb w05-179 #a4685c)'},
  concrete: {slot: 'paint', measured: '#9d9b95', why: 'the balcony slabs'},
  blue: {slot: 'paint', measured: '#8e918f', why: 'palette name only: the grey downpipes'},
  ochre: {slot: 'roofTile', measured: '#7d4f48', why: 'the red pantile roofs (lw w03-179 #8b5c58, overcast)'},
  glass: {slot: 'glass', why: 'window glass'},
};
/** Lane blocks-vdmey-ortelius-20261209: J.M. van der Mey's 1927 Hoofdweg housing (ordekaart 14927), one palette for both
 * halves. Brick read off the 2025-09-25 morning crops between the windows: g1 w02-72 #8c7262 / #826b5c (sunlit), #756358
 * (parapet), g4 w02-72 #8b6f5c / #685846, g6 w01-72 #9c7860 / #86644e; drawn a shade darker than the sunlit
 * readings (the block lanes' in-game frames read light); #6f5348 read a shade red on the first ?engine=own frame. */
const VDMEY_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#6c5649', why: 'the purple-brown brick (g1 w02-72 #826b5c, g4 w02-72 #685846, g6 w01-72 #86644e)'},
  greyBrick: {slot: 'brick', measured: '#5a4239', why: 'the brick courses, the toothed course under the parapet and the sills (in shadow on every crop)'},
  frame: {slot: 'frame', measured: '#e6e3d8', why: 'the white window and door frames'},
  concrete: {slot: 'paint', measured: '#cbc8bd', why: 'the door canopies, balcony slabs and the hood soffits'},
  stone: {slot: 'stone', measured: '#aca89d', why: 'the pale stone door posts and the window frames of Erasmusgracht 17'},
  green: {slot: 'door', measured: '#3d8582', why: 'the teal doors of Hoofdweg 413-459 (g1 w02-72 #558381 sunlit)'},
  ochre: {slot: 'door', measured: '#cf9e25', why: 'the yellow doors of Hoofdweg 473-493 (g6 w01-72 #ae862c, g5 #96762f in shade)'},
  bronze: {slot: 'door', measured: '#2c2d2d', why: 'palette name only: the black doors of Hoofdweg 461-471 and the Erasmusgracht'},
  copper: {slot: 'paint', measured: '#6f7a74', why: 'palette name only: the thin zinc cap on the parapet (w05-72)'},
  pink: {slot: 'paint', measured: '#c8b9d0', why: 'palette name only: the lilac shop surround under the corner tower (w10-72)'},
  slate: {slot: 'bitumen', measured: '#4e4b49', why: 'palette name only: the flat and low-pitched roofs behind the parapet'},
  glass: {slot: 'glass', why: 'window glass'},
  dark: {slot: 'paint', measured: '#2a2826', why: 'the dark depth of the openings and the arrow cut-outs in the doors'},
};
/** Lane blocks-roodenburgh-bock-20261208: J.R. Roodenburgh's 1931 Legmeerstraat housing (ordekaart 10024, monument 222006), one
 * palette for both halves. Brick read off the 2025 crops between the windows: oost-tdb (north face, shade) #6d4c46, w01-269
 * #9b7c77 (above the windows, haze) and #6b6263 (pier), oost-n1 #b97b71 (low sun); the register's red quasi-handvorm brick
 * drawn as the red-brown between the shaded readings. */
const ROODENBURGH_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#7a5045', why: 'the red-brown brick (oost-tdb #6d4c46 in shade, w01-269 #6b6263 pier, oost-n1 #b97b71 sunlit)'},
  frame: {slot: 'frame', measured: '#e8e6dc', why: 'the white window and door frames'},
  concrete: {slot: 'paint', measured: '#d0cfc8', why: 'the white balcony slabs, parapet copings, loggia canopies and dormer fronts (oost-s1)'},
  stone: {slot: 'stone', measured: '#9a9893', why: 'the grey stone bands (speklagen) of the ground storey and the portiek jamb blocks (oost-n1 #a6a49f)'},
  green: {slot: 'door', measured: '#7a4a2c', why: 'palette name only: the varnished wooden (blankhouten) portiek doors'},
  bronze: {slot: 'paint', measured: '#23262a', why: 'palette name only: the black steel balcony rails'},
  pink: {slot: 'paint', measured: '#ecebe4', why: 'palette name only: the white cornice and the broad boxed eaves (oost-n1 #f2f8f1)'},
  slate: {slot: 'bitumen', measured: '#4b4a48', why: 'palette name only: the flat roof decks'},
  ochre: {slot: 'roofTile', measured: '#474b50', why: 'palette name only: the smoked (gesmoorde) dark grey pantiles of the mansards and saddle roofs'},
  blue: {slot: 'frame', measured: '#6e4a33', why: 'palette name only: the dark wooden shop-window frames on the Legmeerplein and Weissenbruchstraat'},
  glass: {slot: 'glass', why: 'window glass'},
  dark: {slot: 'paint', measured: '#2a2826', why: 'the dark depth of the openings'},
};
/** Lane blocks-eldering-dacosta-20261209: C.H. Eldering's 1905 Da Costaplein / Da Costastraat housing (ordekaart 15308), one
 * palette for the five pieces. Brick read off the 2025 crops between the windows: noordwest w05-87 #645b57, w02-88 #7d716d,
 * noordoost w03-268 #857977 (grey-brown, shaded); cream Da Costaplein 3 (w05-211) #eee4c9 and salmon Da Costaplein 1
 * (w06-199) #e7d3ca both sunlit, drawn a step under. */
const ELDERING_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#6a5850', why: 'the grey-brown brick of the fronts (noordwest w05-87 #645b57, w02-88 #7d716d)'},
  red: {slot: 'brick', measured: '#7a4a3c', why: 'the red brick courses at the storey lines'},
  greyBrick: {slot: 'brick', measured: '#4a3c36', why: 'the dark frieze under the cornice'},
  pink: {slot: 'stucco', measured: '#b98d7c', why: 'the salmon walls of the north-east corner houses (w06-199 #e7d3ca sunlit)'},
  ochre: {slot: 'stucco', measured: '#d6c9a6', why: 'the cream plastered front of Da Costaplein 3 (w05-211 #eee4c9 sunlit)'},
  stone: {slot: 'stone', measured: '#8f8c86', why: 'the grey stone plinth'},
  frame: {slot: 'frame', measured: '#e8e8e2', why: 'the white window frames, sashes and gutters'},
  concrete: {slot: 'paint', measured: '#e2e0d8', why: 'the white cornice gutters, dormers, oriel and balcony slabs'},
  slate: {slot: 'slate', measured: '#4a4a4e', why: 'the mansard and flat roofs'},
  glass: {slot: 'glass', why: 'window glass'},
  bronze: {slot: 'door', measured: '#3a2a22', why: 'the dark varnished front doors'},
  dark: {slot: 'paint', measured: '#1e1d1c', why: 'the black iron balcony railings'},
};
/** Lane blocks-looy-reigersbergen-20261209: J. van Looy's 1903 Van Reigersbergenstraat / Van Houweningenstraat block (ordekaart
 * 14762), one palette for the three pieces. The rectified crops are washed out (overcast 2024 Van Houweningenstraat, glare on
 * the 2025 kade); the tones are set from the aimed views (w02-114 thumb) and checked on the in-game frame. */
const LOOY_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#6c4c43', why: 'the dull red-brown brick of the fronts (aimed view w02-114, kade w05-163; first set at #7a5446, read too red in the in-game frame)'},
  ochre: {slot: 'brick', measured: '#c9b07a', why: 'the yellow brick bands, voussoirs and dentil frieze'},
  greyBrick: {slot: 'stone', measured: '#5a4a44', why: 'the dark plinth'},
  stone: {slot: 'stone', measured: '#a9a69e', why: 'the grey stone band and cornice over the ground storey, the gate pilasters, the dakhuis copings'},
  frame: {slot: 'frame', measured: '#e8e8e2', why: 'the white window frames and door frames'},
  concrete: {slot: 'paint', measured: '#e4e2da', why: 'the white gutter cornices'},
  slate: {slot: 'slate', measured: '#4a4a4e', why: 'the slate roofs'},
  glass: {slot: 'glass', why: 'window glass'},
  bronze: {slot: 'door', measured: '#2c4a3e', why: 'the dark green portiek doors and bell panels'},
  dark: {slot: 'paint', measured: '#1e1d1c', why: 'the iron gates of the gateway'},
};
/** Lane blocks-roodenburgh-surinameplein-20261209: J.R. Roodenburgh's 1927 Surinameplein / Hoofdweg housing (ordekaart 15202), one
 * palette for the curved row and the southern block.
 * Brick read off the 2025 crops between the windows: w01-269 #5a3627 / #5e382a (overcast), its 2024 alternate #694b36 /
 * #6f513d, w03-256 #68534d (sunlit, blue cast), the corner tower w14-269 #5a4949; drawn as the warm red-brown between. */
const ROODENBURGH_SURINAME_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#6c4436', why: 'the red brick of the fronts, piers, balcony parapet and towers (w01-269 #5e382a, alt #694b36)'},
  greyBrick: {slot: 'brick', measured: '#4f3a33', why: 'the dark brick plinth course of the ground storey'},
  ochre: {slot: 'stone', measured: '#c8bfae', why: 'palette name only: the cream courses banding the ground storey'},
  stone: {slot: 'stone', measured: '#a7a59d', why: 'the grey stone corbel blocks, parapet coping and tower ledges'},
  frame: {slot: 'frame', measured: '#e8e8e2', why: 'the white window and door frames'},
  concrete: {slot: 'paint', measured: '#e4e2da', why: 'palette name only: the white balcony slab, boxed eaves, dormers and lozenges'},
  slate: {slot: 'roofTile', measured: '#45413f', why: 'palette name only: the dark grey pantiles of the mansards (w01-269 #3f403f)'},
  glass: {slot: 'glass', why: 'window glass'},
  bronze: {slot: 'door', measured: '#6e2e26', why: 'palette name only: the red-brown front doors'},
  dark: {slot: 'paint', measured: '#1e1d1c', why: 'the dark depth of the pavement arches and the portiek'},
};
/** Lane blocks-roodenburgh-shackleton-20261209: J.R. Roodenburgh's 1925-26 Vespuccistraat row (ordekaart 14963), one palette
 * for both halves. Brick read off the overcast 2025 crops between the windows: zuid w06-255 #86645d / #846053, zuid w01-255
 * #815b4a, noord w04-255 #8f6454; drawn a shade under the diffuse reading as the other block lanes (their in-game frames read light). */
const ROODENBURGH_VESPUCCI_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#7a5546', why: 'the red-brown brick of the fronts, ladder strips and parapet teeth (diffuse #846053 / #815b4a)'},
  greyBrick: {slot: 'brick', measured: '#5e4136', why: 'the dark three-course brick bands through and under the windows (zuid w06-255 #614438)'},
  frame: {slot: 'frame', measured: '#e6e8e2', why: 'the white window frames and sashes (zuid w06-255 #dcecea)'},
  concrete: {slot: 'paint', measured: '#cfd0cb', why: 'the concrete canopy slabs over the stair-tower portieken'},
  stone: {slot: 'stone', measured: '#9aa5a0', why: 'the grey parapet cap and the lintel lines of the recesses (zuid w06-255 #a3b0ab)'},
  green: {slot: 'door', measured: '#263028', why: 'the dark green front doors (zuid w06-255 #1b201a)'},
  slate: {slot: 'bitumen', measured: '#4b4a48', why: 'the flat roofs behind the parapet'},
  glass: {slot: 'glass', why: 'window glass'},
  dark: {slot: 'paint', measured: '#2a2826', why: 'the dark depth of the portieken and the vent slits'},
};
/** Lane blocks-merkelbach-bourbon-20261208: B. Merkelbach and J.F. Karsten's 1937 Bos en Lommer housing (ordekaart 14864), one
 * palette for the four parts. Brick read off the overcast 2025 crops between the windows: mk-h-sto w01-314 #766b5e / #887d6c,
 * mk-h-col w01-134 #615547 / #635746; drawn as the brown between, a shade warmer than Versteeg's #6c5d52 across the street. */
const MERKELBACH_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#635547', why: 'the brown brick (mk-h-sto w01-314 #766b5e, mk-h-col w01-134 #615547, overcast; in-game frame read #6b5f53 at #6f6152 against the photo #5d5247, so one step darker)'},
  frame: {slot: 'frame', measured: '#d6d8d0', why: 'the pale grey window frames'},
  concrete: {slot: 'paint', measured: '#c2c4bc', why: 'the pale concrete surrounds and panels of the wide-window bays, door surrounds, balcony decks (mk-h-sto w01-314 #bbc9c9 under a cool cast)'},
  stone: {slot: 'paint', measured: '#9a9d98', why: 'the grey grille rails over the window feet and the row gate (mk-h-sto w01-314)'},
  green: {slot: 'door', measured: '#c9cbc4', why: 'palette name only: the pale grey portiek and row-house doors (mk-h-sto w01-314 #7c817a in shade)'},
  bronze: {slot: 'paint', measured: '#5a4e46', why: 'the dark boarded eaves soffit seen from below (mk-h-sto w01-314 #5a524e)'},
  pink: {slot: 'paint', measured: '#d4d6ce', why: 'palette name only: the pale eaves fascia and gutter boards (mk-h-sto w01-314 #d1d8d0)'},
  slate: {slot: 'bitumen', measured: '#4b4a48', why: 'palette name only: the flat roofs'},
  ochre: {slot: 'roofTile', measured: '#5f5852', why: 'the dark grey-brown pantiles of the one-storey row and the pavilions (cz w02-224)'},
  blue: {slot: 'paint', measured: '#8c918f', why: 'the grey slatted balcony balustrades on the court sides (cz w02-224)'},
  dark: {slot: 'paint', measured: '#2a2826', why: 'the dark depth of the row gate'},
  glass: {slot: 'glass', why: 'window glass'},
};
/** Lane blocks-berlage-spreeuwenpark-20261208: H.P. Berlage and J.C. van Epen's 1915 Vogelbuurt complex (ordekaart 14222,
 * gemeentelijk monument 200719), one palette for both parts. The 2025-09-04 crops are overcast with a strong cool cast (the white
 * eaves read #cbe5e7 on s w06-221, the brick #717572-#888889); brick and door corrected by taking the eaves as white
 * (brick #8e827e-#8f8383, door #35413f) and drawn a shade browner and darker, as the register's brown brick and the round 25-28
 * Vogelbuurt lanes found the in-game frame reads lighter than the panoramas. */
const BERLAGE_SPREEUWEN_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#6b564e', why: 'the brown brick in cross bond (register; s w06-221 #727677 / #888889, s w01-221 #717572 under the cast, #8e827e with the eaves as white)'},
  greyBrick: {slot: 'brick', measured: '#5d4842', why: 'the corbelled segmental brick hoods over the entrances and the toothed courses under the eaves of the entrance bays, a step darker'},
  ochre: {slot: 'frame', measured: '#ddd6c0', why: 'the cream outer window and door frames (s w06-221, n w02-278)'},
  red: {slot: 'frame', measured: '#6e2a25', why: 'the red-brown sashes, glazing bars and dormer lights (s w06-221, s w02-131)'},
  stone: {slot: 'paint', measured: '#ebeae3', why: 'the white boxed eaves and rafter feet, the white canted oriels and the white dormers (s w06-221 #cbe5e7 under the cast)'},
  green: {slot: 'door', measured: '#2f403a', why: 'the dark green doors (s w06-221 #2a3a39 under the cast)'},
  copper: {slot: 'roofTile', measured: '#93533f', why: 'palette name only: the red pantile slopes (register: renewed red kruispannen; s w06-221, n w02-278)'},
  slate: {slot: 'bitumen', measured: '#5a5654', why: 'palette name only: the flat decks behind the street slopes'},
  glass: {slot: 'glass', why: 'window glass'},
};
/** Lane blocks-epen-noord-20261208: J.C. van Epen's 1920 Havikslaan / Zwaluwstraat block (ordekaart 14228, gemeentelijk monument
 * 200715), one palette for both parts. The 2025-09-04 crops are overcast with a cool cast (brick #685e59-#82786d, soffit #424240
 * in shade); the brick taken as a warm brown beside Berlage and Van Epen's Spreeuwenpark (#6b564e), the frames white. */
const EPEN_VOGELBUURT_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#6a5047', why: 'the brown brick in Flemish bond (hav-00 #726854, zw-00 #80796a under the overcast cast; warmer in the aimed thumbnails); #6f5045 read a shade red in the ?engine=own oblique'},
  greyBrick: {slot: 'brick', measured: '#4f3a33', why: 'the header course over the plinth and the chimney caps, a step darker than the wall'},
  stone: {slot: 'paint', measured: '#ebeae3', why: 'the white boxed overhang and the white dormers (hav-00, zw-00)'},
  frame: {slot: 'frame', measured: '#ecebe4', why: 'the white outer window and door frames'},
  red: {slot: 'frame', measured: '#6e2a25', why: 'the red-brown sashes and dormer lights (hav-00, zw-00)'},
  green: {slot: 'door', measured: '#2f403a', why: 'the dark green doors (hav-00, zw-00)'},
  copper: {slot: 'roofTile', measured: '#7f4e40', why: 'palette name only: the renewed red pantiles (register 200715; hav-00 sunlit); #93533f read bright orange in the ?engine=own oblique against the brown-red photos'},
  slate: {slot: 'bitumen', measured: '#4a4a4a', why: 'palette name only: the grey gutters and the flat decks'},
  blue: {slot: 'paint', measured: '#6f8fa6', why: 'palette name only: the painted board in the old shop window on the Eksterstraat (w08-311)'},
  glass: {slot: 'glass', why: 'window glass'},
};
/** Lane blocks-leliman-koekoeksplein-20261207: J.H.W. Leliman's Koekoeksplein complex (ordekaart 14247, 1920-21). The 2025-09-04
 * crops are overcast with a cool cast (w04-191 brick piers #70645a-#827467, w01-33 sunlit #8a5a4c); the frames a pale cream-yellow
 * (w04-191 #b7b48f in shade, #e0e4c8 lit), the dormer cheeks and gable boarding mint (w04-191 #b1e1be lit). */
const LELIMAN_KOEKOEK_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#6a524b', why: 'the purple-brown brick (w04-191 #70645a-#827467 overcast with a cool cast, w01-33 #8a5a4c sunlit); #6f5049 read #865d50 in the ?engine=own oblique, redder than the panoramas, so less red'},
  stone: {slot: 'stucco', measured: '#ddd2a2', why: 'the cream boarded dormer fronts and caps and the corner oriel bodies (w04-191, w07-101), the frames\' paint on boards'},
  ochre: {slot: 'frame', measured: '#d6c995', why: 'the cream-yellow window, door and oriel frames, the eaves boarding, dormer fronts and shelves (w04-191 #b7b48f shade, #e0e4c8 lit)'},
  frame: {slot: 'frame', measured: '#ece9dd', why: 'the white sashes and glazing bars'},
  green: {slot: 'door', measured: '#2f4a40', why: 'the dark green doors (w04-191 #354d46)'},
  greyBrick: {slot: 'brick', measured: '#563f39', why: 'the darker soldier course of upright bricks over the ground floor (w01-33, lane gap-vogelbuurt-20261207): drawn a step darker than the wall brick #6a524b'},
  blue: {slot: 'paint', measured: '#9fc7a6', why: 'palette name only: the mint-green boarded dormer cheeks and gable tops (w04-191 #b1e1be lit)'},
  red: {slot: 'roofTile', measured: '#8c5446', why: 'the red-brown pantile roofs (w03-192 #917970 under the cast, w04-191); #9a5040 read #a3513d in game, more orange than the photos'},
  slate: {slot: 'bitumen', measured: '#4f4d4b', why: 'palette name only: the flat decks behind the street slopes'},
  glass: {slot: 'glass', why: 'window glass'},
};
/** Lane blocks-staal-linnaeus-20261208: J.F. Staal's 1925-26 Pythagorasstraat / Copernicusstraat / Galileiplantsoen complex
 * (ordekaart 13078), one palette for the three parts. The 2025-06-20 crops are sunlit and hazy (zuid w02-46 brick #9d9b90 lit),
 * the 2024-09-17 noord crop in shade (#43413d); the brick taken as a purple-brown between them, the frames as white. */
const STAAL_LINNAEUS_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#6a5249', why: 'the purple-brown brick (zuid w02-46 #9d9b90 sunlit through haze, noord w02-46 #43413d in shade)'},
  stone: {slot: 'stucco', measured: '#e6e3d8', why: 'the white boarded ground band, the weatherboarded first floors, the ledge and the dormer fronts'},
  frame: {slot: 'frame', measured: '#ece9dd', why: 'the white window and door frames and glazing bars'},
  green: {slot: 'door', measured: '#2a302e', why: 'the black-green doors (zuid w02-46 #353f3b)'},
  greyBrick: {slot: 'brick', measured: '#4f3d37', why: 'the darker brick course at 6.0 m and the chimney caps'},
  blue: {slot: 'slate', measured: '#6d6f70', why: 'palette name only: the grey zinc dormer cheeks'},
  red: {slot: 'roofTile', measured: '#8f5a48', why: 'the red pantile roofs and the kicked eaves (zuid w04-136, w05-226 sunlit)'},
  slate: {slot: 'bitumen', measured: '#3d3b3a', why: 'palette name only: the gutters and flat decks'},
  glass: {slot: 'glass', why: 'window glass'},
};
/** Lane blocks-baanders-roosevelt-20261207: H.A.J. and J. Baanders' 1933-34 Rooseveltlaan complex (ordekaart 10884, gemeentelijk
 * monument 222206), one palette for the four parts. The 2025-07-14 crops are overcast with a cyan cast (the white frames read
 * #7f9e9b on w05-330, the brick #676661 shaded, the stone base #89968c); brick and stone corrected by taking the frames as white. */
const BAANDERS_ROOSEVELT_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#6a5246', why: 'the brown brick of the fronts (w05-330 #676661 / #6f695e under the cast, frames as white)'},
  greyBrick: {slot: 'accent', measured: '#7a5f4c', why: 'the lighter soldier-course panels over the windows (w05-330)'},
  stone: {slot: 'stone', measured: '#c9c4b6', why: 'the natural-stone base, sill band, rusticated blocks, stoops and sills (w05-330 #89968c under the cast)'},
  frame: {slot: 'frame', measured: '#ecebe4', why: 'the white sash windows and the broad white boarded eaves (register: all woodwork white)'},
  concrete: {slot: 'stone', measured: '#b9b6ad', why: 'the balcony slabs over the portieken (w05-330)'},
  slate: {slot: 'bitumen', measured: '#4c4846', why: 'the flat roofs behind the sloped fronts'},
  red: {slot: 'roofTile', measured: '#4d4846', why: 'the smoked (gesmoorde) Hollandse pantiles of the sloped roof fronts and the Maasstraat roofs (register)'},
  dark: {slot: 'door', measured: '#2a2b2c', why: 'the open stairs, the dark stair grilles and the black balcony and stoop rails'},
  ochre: {slot: 'door', measured: '#8a5230', why: 'the stained wooden house doors in the stone base (w05-330)'},
  bronze: {slot: 'paint', measured: '#2a2c2d', why: 'palette name only: the black bar rails of the balconies and stoops (w05-330); railings, not openings'},
  pink: {slot: 'paint', measured: '#e9e8e0', why: 'palette name only: the broad white boarded eaves (w05-330; register: wide wooden overhang); not a frame, so the openings audit does not judge the eaves boxes as windows'},
  glass: {slot: 'glass', why: 'window glass'},
};
/** Lane blocks-peters-amstelveenseweg-20261207: L. Peters' 1928 Stadionbuurt complex (ordekaart 10203), one palette for the three
 * parts. The 2025 crops carry a strong cyan cast (brick reads neutral: w01-89 shaded piers #414547/#3f403b, w03-168 sunlit
 * #87867d, w02-348 #616c67); drawn as the dark purple-brown the panoramas show once the cream frames are taken as neutral. */
const PETERS_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#5d4a46', why: 'the purple-brown brick (w01-89 #414547 shaded, w03-168 #87867d sunlit, w02-348 #616c67; cast-corrected warm; #5f4a44 read a shade red in the in-game frame, so cooled)'},
  greyBrick: {slot: 'brick', measured: '#4a3c38', why: 'the darker plinth and brick arch round the tower gate'},
  frame: {slot: 'frame', measured: '#e2dcc0', why: 'the cream window frames, the glazed bands, ledges, oriel boxes and stair-light grilles (w03-168 sunlit cream)'},
  stone: {slot: 'frame', measured: '#e2dcc0', why: 'palette name only: the cream door frames'},
  concrete: {slot: 'stone', measured: '#b9b6ad', why: 'the grey concrete ledge over the Amstelveenseweg shops and the canopies over the portieken (w01-89, w03-168)'},
  slate: {slot: 'bitumen', measured: '#4f4d4b', why: 'the flat bitumen roofs'},
  dark: {slot: 'door', measured: '#26292b', why: 'the recessed portieken, dark doors and the black railing on the Amstelveenseweg band (w01-89)'},
  red: {slot: 'door', measured: '#7a2e2a', why: 'the red storage doors and the tower gate on the Hestiastraat (w12-258, w21-257)'},
  glass: {slot: 'glass', why: 'window glass'},
};
/** Lane blocks-walenkamp-meeuwenlaan-20261207: H.J.M. Walenkamp's Vogelbuurt complex (ordekaart 14002, 1921), one palette for
 * the three parts. The 2025 crops carry a strong cyan cast (the cream oriels read #b7cbba on w01-243); brick measured there
 * and corrected by the cream, against the 2018 overcast crop (w03-77) and the 2020 sunlit one (w05-77). */
const WALENKAMP_MEEUWEN_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#7c5c4e', why: 'the red-brown brick (in game #8a5d4c read #9d664f, redder and lighter than the panorama brick #866a59-#8a796d, so dulled): w01-243 piers #867b72 (cast; #ac8b83 corrected by the cream oriel), w03-77 2018 overcast #584741, w05-77 2020 sunlit #cf9f7e'},
  stone: {slot: 'stucco', measured: '#ebe6d6', why: 'the white eaves box and brackets, bargeboards, boarded gable tops, dormers and cream oriels (w01-243 oriel #b7cbba under the cast)'},
  frame: {slot: 'frame', measured: '#ebe6d6', why: 'the cream-white window and door frames'},
  green: {slot: 'door', measured: '#34503f', why: 'the dark green doors (w01-243 #5b7578 under the cast)'},
  red: {slot: 'roofTile', measured: '#57524f', why: 'the dark grey pantile roofs (w01-243 #6f797a, w08-243 #6d7777 under the cast; w03-77 2018 #645d66)'},
  pink: {slot: 'accent', measured: '#b0573c', why: 'the orange-red brick courses (w05-77, w01-243)'},
  concrete: {slot: 'stucco', measured: '#e3d9bf', why: 'the cream lintel over each door group (w01-243, w03-77)'},
  slate: {slot: 'bitumen', measured: '#4f4d4b', why: 'palette name only: flat roof decks behind the slopes'},
  glass: {slot: 'glass', why: 'window glass'},
};
/** Lane blocks-vorkink-burenstraat-20261207: P. Vorkink's 1937 Bos en Lommer housing (ordekaart 14866), one palette for the
 * four parts. Brick read off the brief crops: overcast 2025 #6d6258 (vorkink-burenstraat w01-314) and #746a5a (doorman w01-78),
 * the sunlit 2025 east front lighter (#99a191, oost w04-78); drawn as the overcast grey-brown. */
const VORKINK_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#75685b', why: 'the grey-brown brick (w01-314 #6d6258, doorman w01-78 #746a5a overcast; oost w04-78 #99a191 sunlit)'},
  dark: {slot: 'stucco', measured: '#363636', why: 'the charcoal render of the wing heads and ends (doorman w03-168 #373737)'},
  frame: {slot: 'frame', measured: '#e9e7e0', why: 'the white window and door frames'},
  green: {slot: 'door', measured: '#3f514d', why: 'the teal portiek doors and storage doors (w01-314 #404e49)'},
  concrete: {slot: 'paint', measured: '#bdb8b0', why: 'the pale boarded eaves soffit (w01-314 #76706b from below, overcast) and the balcony and gallery slabs'},
  blue: {slot: 'paint', measured: '#6b7878', why: 'the grey-green balcony railings (w01-314 #727d7e)'},
  stone: {slot: 'paint', measured: '#dedcd5', why: 'the pale gallery balustrades on the court sides (doorman w08-135)'},
  red: {slot: 'roofTile', measured: '#8a5a48', why: 'the red pantile hipped roofs of the links (doorman w03-168 #54463e overcast, in shade)'},
  slate: {slot: 'bitumen', measured: '#4b4a48', why: 'palette name only: the flat roofs'},
  sandstone: {slot: 'stucco', measured: '#e6e3dc', why: 'the white-rendered shop pavilion at the north-east corner (oost w08-44)'},
  pink: {slot: 'paint', measured: '#a8392f', why: 'the red fascia band over the pavilion shop windows (oost w08-44)'},
  glass: {slot: 'glass', why: 'window glass'},
};
/** Lane blocks-noorlander-hasebroek-20261207: W. Noorlander's Kinkerbuurt block (ordekaart 15511, 1915), one palette for
 * both parts. Brick read off the brief crops: the 2025 overcast crops read cool (#5c6467, w02-298), the 2024 leaf-off alt warm
 * (#6f5c42, w02-159.alt) and the sunlit 2018 crop lighter (#846e64, tmp-sw w01-159); drawn as the dark purple-brown between. */
const NOORLANDER_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#584b46', why: 'the dark purple-brown brick (w02-298 #5c6467 overcast, w02-159.alt #6f5c42, tmp-sw w01-159 #846e64 sunlit); #6e5a50 read light and red on the sun=camera sheet, #5c4b45 still red-purple in the ?engine=own oblique, so less red'},
  greyBrick: {slot: 'brick', measured: '#3f3532', why: 'the darker string course over the ground floor and the gable-window sills (w02-298)'},
  stone: {slot: 'stucco', measured: '#ece9df', why: 'the white boxed eaves, its brackets and the dormers (w02-298, w05-336)'},
  frame: {slot: 'frame', measured: '#ebe6d6', why: 'the cream-white sash windows and door frames (w02-159 #b5b2a5 in shade)'},
  green: {slot: 'door', measured: '#33463f', why: 'the dark green door pairs (w02-298 #39494b)'},
  red: {slot: 'roofTile', measured: '#9c6a50', why: 'the red pantile saddle roofs (w02-159.alt #a27759)'},
  slate: {slot: 'bitumen', measured: '#4f4d4b', why: 'palette name only: the flat roof decks behind the slopes'},
  blue: {slot: 'accent', measured: '#6f9aa0', why: 'the green glazed tiles under the stair lights (w05-336 #84a1a6)'},
  glass: {slot: 'glass', why: 'window glass'},
};
/** Lane blocks-leliman-tugela-20261207: J.H.W. Leliman's Transvaalbuurt block (ordekaart 12971, 1919-21), one palette for the
 * two parts. The 2025-06-20 crops are sunlit and warm (brick #6f5047-#8a6a5e in shade on west w01-334 and oost w01-63,
 * lighter in sun); the frames a deep ochre, the sashes white. */
const LELIMAN_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#876d63', why: 'the purple-brown brick (west w01-334 shaded wall #6f5047-#7d5d52; oost w01-63 #7a5b50, wall-63 tile #6d6869-#6f675c sunlit); #6e5048 read darker than the sunlit w02-154 photo on the sun=camera sheet, #7f5c4f darker and redder (#705448) than the photos in the ?engine=own oblique, so lighter and less red (lane gap-colours-20261207)'},
  greyBrick: {slot: 'brick', measured: '#4f3d3a', why: 'the darker header lattice of the frieze under the eaves and its corbel course (w02-154 #4a3b39-#5a4744)'},
  ochre: {slot: 'frame', measured: '#b98a2e', why: 'the ochre outer window frames, door frames and oriel frames (w02-154 #b48a34-#c99a3d sunlit)'},
  pink: {slot: 'paint', measured: '#b98a2e', why: 'palette name only: the ochre eaves fascia, dormer caps and canopies, the same paint as the frames (leliman-tmp-bend w06-149 canopy #c39432)'},
  stone: {slot: 'stucco', measured: '#ebe8df', why: 'the white boarded eaves soffit and the dormer fronts (w01-63 soffit #e6e4da)'},
  frame: {slot: 'frame', measured: '#ebe8df', why: 'the white sashes and glazing bars'},
  green: {slot: 'door', measured: '#2f5a48', why: 'the green doors and the panelled double door (w02-154 doors #2f4a33; w01-63 gate #2f6d5c)'},
  concrete: {slot: 'stone', measured: '#c9c5bb', why: 'the light natural-stone door surrounds and oriel corbels (w01-63 #c2c3bd)'},
  red: {slot: 'roofTile', measured: '#b0583d', why: 'the red-orange pantile roofs (w10-155, w13-243 thumbs)'},
  slate: {slot: 'bitumen', measured: '#4f4d4b', why: 'palette name only: the flat roof decks behind the slopes'},
  blue: {slot: 'slate', measured: '#8c9396', why: 'the zinc caps of the corner oriels (w13-243)'},
  glass: {slot: 'glass', why: 'window glass'},
};
/** Lane blocks-epen-bertelman-20261207: J.C. van Epen's Bertelmanplein block (ordekaart 10180, 1921). Brick read off the
 * 2025 rectified crops (medians #6b6c69-#877b70 in shade and overcast, the sunlit 2022 crop much lighter), drawn warm as the
 * contact sheet reads it; without tags the city look re-dresses the palette. */
/** Lane blocks-epen-bertelman2-20261207: J.C. van Epen's 1926 block (ordekaart 10179, rijksmonument 504924). The 2025 crops
 * are desaturated with a cyan cast (brick medians #6d6763-#827a7a on epen-des-presstraat w01-305, ground band #515153, door
 * #253334); the brick drawn purple-brown at that lightness, the register's red pantiles as the w02-37 thumb reads them. */
const EPEN_1926_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#685550', why: 'the purple-brown brick (w01-305 medians #6d6763-#827a7a, warmed off the cyan cast; cooled on the camera-matched sheet)'},
  greyBrick: {slot: 'brick', measured: '#574745', why: 'palette name only: the darker brick ground storey and door surrounds (w01-305 #515153)'},
  frame: {slot: 'frame', measured: '#ece7d8', why: 'the cream-white window frames'},
  stone: {slot: 'frame', measured: '#ece7d8', why: 'palette name only: the cream door frames'},
  slate: {slot: 'roofTile', measured: '#874c3e', why: 'palette name only: the red pantile saddle roofs (register; w02-37) and the eaves band'},
  concrete: {slot: 'bitumen', measured: '#5f605e', why: 'palette name only: unused flat pieces'},
  dark: {slot: 'door', measured: '#24332f', why: 'the dark green doors and chimney caps (w01-305 door median #253334)'},
  glass: {slot: 'glass', why: 'window glass'},
};
const EPEN_BERTELMAN_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#7c6256', why: 'the red-brown brick (2025 crops w01-215, w10-171, w07-337; drawn warmer than the shaded medians)'},
  greyBrick: {slot: 'brick', measured: '#5a4a44', why: 'palette name only: the darker brick plinth band'},
  frame: {slot: 'frame', measured: '#e4dcc4', why: 'the cream window and stair-light frames'},
  stone: {slot: 'frame', measured: '#e4dcc4', why: 'palette name only: the cream door frames'},
  slate: {slot: 'roofTile', measured: '#7d4a3c', why: 'palette name only: the red tiled parapet coping (w05-67, w07-337)'},
  concrete: {slot: 'bitumen', measured: '#5f605e', why: 'palette name only: the flat bitumen roofs'},
  dark: {slot: 'door', measured: '#262d31', why: 'the dark front doors, lanterns and chimney caps (w01-215 door median #303b3e)'},
  glass: {slot: 'glass', why: 'window glass'},
};
/** Lane blocks-epen-lippits-hart-20261207: J.C. van Epen's woon/winkelblok on the Roelof Hartstraat (ordekaart 10111,
 * rijksmonument 527823), one palette for the three fronts. The 2025-07-30 crops are desaturated with a cyan cast (brick
 * #847a70 neutral on the sunlit Terborgstraat w01-197, #787a79 on the Roelof Hartstraat w01-7); the register's "rood/grauw
 * kruisverband" is drawn red-brown at that lightness, a shade under Lippits & Scholte's #846659. */
const EPEN_HART_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#7c6251', why: 'the red/grey cross-bond brick (epen-gerard-terborgstraat w01-197 #847a70, epen-roelof-hartstraat w01-7 #787a79 neutral; cast-corrected warm); #7a5f55 read a shade cool and purple (#6c564d) in the ?engine=own oblique beside the photos\' warm grey-brown, so less blue (lane gap-colours-20261207)'},
  greyBrick: {slot: 'brick', measured: '#5a4642', why: 'the darker purple-brown brick of the shop storey and plinth (w01-7 #4e4f52-#535b5b neutral; register: "rood paarse baksteen")'},
  frame: {slot: 'frame', measured: '#ebe9e2', why: 'the white window, door and stair-strip frames'},
  stone: {slot: 'frame', measured: '#ebe9e2', why: 'the white door frames'},
  slate: {slot: 'roofTile', measured: '#6e4a40', why: 'palette name only: the dark brick parapet coping'},
  concrete: {slot: 'bitumen', measured: '#5f605e', why: 'palette name only: the flat bitumen roofs'},
  dark: {slot: 'door', measured: '#262d31', why: 'the black doors with iron grilles and the hoist beams (w01-197)'},
  red: {slot: 'door', measured: '#8c3a30', why: 'the red house and shop doors on the Roelof Hartstraat (w01-7)'},
  sandstone: {slot: 'stone', measured: '#b5b0a6', why: 'the concrete oriel consoles (register: "betonnen afgeschuinde consoles")'},
  glass: {slot: 'glass', why: 'window glass'},
};
/** Lane blocks-kuipers-rivieren-20261207: T. Kuipers & A.U. Ingwersen's Schinkelbuurt complex (1914, monument 222106). The
 * 2025-07-30 recording crops are desaturated with a cyan cast (brick #5b5b59-#868076 neutral); the register calls the brick
 * rose-brown ("rosebruine baksteen"), drawn as that at their lightness. */
const KUIPERS_VEER_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#7d5a4c', why: 'the rose-brown brick: w01-335 / w03-282 crops #5b5b59-#676362 in shade, #868076-#928b83 sunlit (vlietstraat w01-158), warmed to the register\'s rose-brown'},
  greyBrick: {slot: 'brick', measured: '#74503f', why: 'the rowlock arches over the portieken, a shade darker than the wall'},
  stone: {slot: 'stucco', measured: '#e2ddd0', why: 'the white cordon, eaves, oval hoods, imposts and dormer fronts (crop #a7bfc5 cyan cast in sun)'},
  frame: {slot: 'frame', measured: '#ebe9e2', why: 'the white sashes'},
  dark: {slot: 'frame', measured: '#26302c', why: 'the dark green outer window frames and shutter frames (crop #332826-#2f1d1d in the portiek shade)'},
  red: {slot: 'roofTile', measured: '#9a4b36', why: 'the red pantile saddle roofs (register: "met rode pannen gedekte dakschilden")'},
  pink: {slot: 'paint', measured: '#e8e2d8', why: 'the white fields of the hourglass shutters'},
  green: {slot: 'paint', measured: '#2c3a32', why: 'the dark green shutter frames'},
  blue: {slot: 'accent', measured: '#3b5a78', why: 'the blue glazed brick reveals of the portieken (register: "in blauwgeglazuurde steen gemetselde dagkanten")'},
  slate: {slot: 'bitumen', measured: '#4f4d4b', why: 'the flat roof decks between the saddle roofs (3DBAG pieces under 15 degrees)'},
  glass: {slot: 'glass', why: 'window glass'},
};
/** Lane blocks-kuipers-zaanhof-20261208: the same architects' Zaanhof flats (1918, ordekaart 14344, rijksmonument 526730). The
 * 2025-10-02 Zaanstraat crops are overcast (brick #63534a-#72574c, the gate pand p66b #664c40); the 2025-07-03/09-29
 * Spaarndammerdijk crops carry a cool cast (#515a62-#5b5650). */
const KUIPERS_ZAANHOF_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#6b5045', why: 'the brown-red brick (Zaanstraat c15/c75 #63534a-#72574c overcast, gate p66b #664c40)'},
  greyBrick: {slot: 'brick', measured: '#563c34', why: 'the rowlock arches round the portieken and gateways and the toothed course under the gutter, a step darker'},
  stone: {slot: 'stucco', measured: '#cdb98f', why: 'the cream stone lintels over the door pairs (c75 #866c50 in shade), the keystones and springers, the cream gutter and dormers'},
  frame: {slot: 'frame', measured: '#ecebe4', why: 'the white sashes and top-light bars'},
  red: {slot: 'frame', measured: '#6b2c26', why: 'the red-brown outer window frames'},
  bronze: {slot: 'door', measured: '#7a2e27', why: 'the red-brown doors beside the portieken'},
  dark: {slot: 'frame', measured: '#2b2523', why: 'the oval lights\' dark frames and the stair halls behind the portieken'},
  slate: {slot: 'slate', measured: '#4d5156', why: 'the blue-grey slate mansards and gables\' copings (c69 roof #515a62 under the cool cast)'},
  glass: {slot: 'glass', why: 'window glass'},
};
/** The same architects' De Pijp complex (1922): brown brick under slate mansards. The 2025-09-29 crops are overexposed; the
 * 2024-09-04 view of the Talmastraat (w01-168 alt) is the tone source. */
const KUIPERS_TALMA_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#84695a', why: 'the brown brick: w01-168 alt crop #93a179/#708167 under the tree cast, #808682 on lutmastraat w01-348 alt; drawn brown at that lightness'},
  slate: {slot: 'slate', measured: '#505457', why: 'the slate mansards and the slate-hung copings of the raised blocks (crop #4e5458 in shade)'},
  stone: {slot: 'stucco', measured: '#e6e3da', why: 'the white oriel canopies and bands'},
  frame: {slot: 'frame', measured: '#ebe9e2', why: 'the white window frames'},
  dark: {slot: 'door', measured: '#2c2f30', why: 'the black portiek doors and the porch recesses'},
  concrete: {slot: 'stone', measured: '#a9a69d', why: 'the grey concrete lintels over the portieken'},
  glass: {slot: 'glass', why: 'window glass'},
};
/**
 * Explicit material slots for bespoke landmark builders (lane #138, re-tag of inferred slots).
 *
 * The landmark builders paint by palette name (`slate`, `red`, `ochre`, …) and the city look (the default) reads a
 * slot from that name and colour (src/canalRecall/look/materialSlotInference.ts). Where the name says one material and
 * the building is another (a tiled roof drawn in `slate`, a painted steel container drawn in `red`, buff brick walls
 * drawn in `sandstone`), the builder declares the slot here, per model and per palette name, judged against the photo.
 *
 * `build-manual-landmarks.ts` writes the tag on export; `apply-material-slot-tags.ts` writes it into the shipped GLB and
 * its lod1 without touching geometry (JSON chunk only). The tag keeps `materialSlotSource: 'inferred'`, because
 * signature-landmarks-source.js `_dress` treats any non-inferred slot as an opt-in to the legacy recipe look under
 * `?cityLook=0`. `materialSlotTag: 'builder'` marks it as declared, not guessed.
 *
 * The city look is the default (`cityLookEnabled()` is true unless `?cityLook=0`), so these tags, and a `measured`
 * colour in particular, change what every player sees; `?cityLook=0` falls back to the GLB's base colours.
 */
import type {MaterialSlot} from '../../src/canalRecall/look/palette';

/**
 * `measured`: the surface colour was measured from open imagery (an orthophoto for a roof). The tag then writes
 * `tint: measured` and `tintSource: 'measured'`, so the city look draws that colour as is instead of mapping the palette
 * colour into its range: a light flat roof otherwise takes the warm-gravel tone whatever its colour (cityRoofTint has
 * gravel and bitumen for flat roofs, never the pale membrane; the Ziggo Dome's white membrane read tan, lane #226).
 */
export type SlotTag = {readonly slot: MaterialSlot; readonly why: string; readonly measured?: string};

export const MATERIAL_SLOT_TAG = 'builder';

/** K.P.C. de Bazel's Zaandammerplein woonblok A (three parts, one palette; lane blocks-spaarndam-20261206). Tints measured
 * from the 2025 crops: the purple-brown brick matched the camera-matched sheet (photo #6b5a4d, model #6d5a4c on w03-68). */
const ZAANDAMMERPLEIN_A: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#7d6558', why: 'the purple-brown brick above the plinth: sunlit w12-80 crop #8f7d6f-#9a826d, shaded w06-2 #69635e (blue cast); checked on the sun=camera sheet of w03-68 (photo #6b5a4d, model #6d5a4c)'},
  greyBrick: {slot: 'brick', measured: '#706f6a', why: 'the grey brick plinth to 3.4 m (w12-80 #6e6c61 sunlit, w06-2 #4e575d shaded); its dark courses are the blue slot'},
  blue: {slot: 'brick', why: 'palette name only: the near-black footing and the dark brick courses, arch rings and oculi surrounds'},
  stone: {slot: 'stucco', measured: '#d9cfb8', why: 'palette name only: the cream eaves, soffits, gablets, loggia sides and balcony slabs (gablet w12-80 #7f705b in shade under the eaves, scaled to the white frames)'},
  concrete: {slot: 'paint', why: 'palette name only: the white-painted dormer fronts and cheeks'},
  green: {slot: 'door', why: 'the dark green front doors (w06-2, w09-156)'},
  red: {slot: 'roofTile', why: 'palette name only: the red-brown roof tiles (w12-80 #a57e6b sunlit)'},
  bronze: {slot: 'paint', why: 'palette name only: the grey bar rails of the loggias, not bronze'},
};

/** Woonblok C of the same complex (two parts, one palette; lane blocks-spaarndam2-20261206): its brick reads warmer and
 * lighter than blok A's on the 2025 crops. Measured on the sun=camera sheet of the Houtrijkstraat fronts: photo brick
 * #77644e-#ac8d77 (median #8a7766) against #6d5a4c rendered from blok A's #7d6558, scaled per channel. */
const ZAANDAMMERPLEIN_C: Readonly<Record<string, SlotTag>> = {
  ...ZAANDAMMERPLEIN_A,
  brick: {slot: 'brick', measured: '#7e6452', why: 'the brown brick above the plinth: w02-182/w01-142/w04-244 photo tiles of the sun=camera sheet #77644e-#ac8d77 (median #8a7766, the low sun warms them); #9c8170 read pink-salmon (#8a7568) in the ?engine=own oblique against the darker brown of the overcast crops (van-hallstraat _00707 #7f6b5d-#887265), so darkened (lane gap-colours-20261207)'},
  greyBrick: {slot: 'brick', measured: '#8f857a', why: 'the banded grey plinth read as a whole (grey brick with dark courses): photo #8a7b6b against model #5e5e59 on w02-182'},
};

/** De Bazel's Van Hallstraat block (four sides, one palette; lane blocks-spaarndam2-20261206): a purple-brown brick, a
 * little cooler than woonblok C's, on the 2025 crops (_00707 overcast #7f665a-#8e7465), the rest as blok A. */
const VAN_HALLSTRAAT: Readonly<Record<string, SlotTag>> = {
  ...ZAANDAMMERPLEIN_A,
  brick: {slot: 'brick', measured: '#7a6359', why: 'the purple-brown brick: 2025_10_02_08_06_04_00707 overcast crop #816e61-#a58b7b (mean #937c6e, wall-258 tile #7f6b5d-#887265); #a88a80 read pink-salmon (#bd9583 sunlit) in the ?engine=own oblique, so a darker brown a shade cooler than woonblok C (lane gap-colours-20261207)'},
};

/** Lane blocks-nieuwen-amstel-churchill-20261207: B. van den Nieuwen Amstel jr.'s Churchill-laan complex (ordekaart 10821, 1927), one
 * palette for the four parts. The 2025-07-14 recording_12-49-24 crops are desaturated (brick medians #757271-#7c7877 on the sunlit
 * bays, #54514d on the shaded tower cheeks); the brick drawn the dark purple-brown it reads as at that lightness. */
const NIEUWEN_AMSTEL_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#765f56', why: 'the dark purple-brown brick (oost w02-5/w03-5 medians #757271-#7c7877 with the cast removed)'},
  greyBrick: {slot: 'brick', measured: '#4e413c', why: 'the dark brick plinth and the tower feet'},
  stone: {slot: 'stucco', measured: '#e4dfcc', why: 'the cream boarded eaves soffits and fascias'},
  concrete: {slot: 'stucco', measured: '#e2e0d8', why: 'the white concrete canopies over the tower doors and the slabs on the centrepiece'},
  frame: {slot: 'frame', measured: '#ebe8de', why: 'the white window frames and dormers'},
  red: {slot: 'roofTile', measured: '#8f6253', why: 'the red-brown pantile roofs and the eaves skirts'},
  dark: {slot: 'door', measured: '#6b3326', why: 'the red-brown doors in the tower recesses (w08-359)'},
  slate: {slot: 'bitumen', measured: '#55524f', why: 'palette name only: the flat roof decks behind the ridge (3DBAG pieces under 12 degrees)'},
  glass: {slot: 'glass', why: 'window glass'},
};
/** Lane blocks-dunnebier-geuzenkade-20261208: J. Dunnebier's Geuzenhof (ordekaart 15016, 1933-35, gemeentelijk monument 200722),
 * one palette for the four parts. The 2025-09-26 recording 08_31_34 crops are overcast with a slight warm cast (the white frames
 * read #b0aba3 in shade on t1, Willem de Zwijgerlaan 132-134); brick medians #84694d-#886f55 (t1), #7c6448 (stack bay), #95806b
 * (east1, Geuzenkade 70-71, lit); the plinth #57534b-#5d5b58. */
const DUNNEBIER_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#8a6e55', why: 'the yellow-brown brick in stretcher bond (register: gele baksteen; t1 #84694d-#886f55, east1 #95806b lit)'},
  greyBrick: {slot: 'brick', measured: '#4f4d4a', why: 'the heavy blue-grey brick plinth and the portiek sides (t1 #57534b, east1 #5d5b58)'},
  stone: {slot: 'stone', measured: '#c4bfb2', why: 'the artificial-stone canopies, chimney consoles, sills, gate lintels and corner bands (register: kunststeen)'},
  concrete: {slot: 'stone', measured: '#b9b6ad', why: 'the concrete storage-window frames over the plinth and the court gallery slabs'},
  frame: {slot: 'frame', measured: '#ecebe4', why: 'the white window frames (register: woodwork painted white)'},
  pink: {slot: 'paint', measured: '#e9e8e0', why: 'palette name only: the broad white boarded eaves (register: flinke houten overstekken); not a frame, so the openings audit does not judge the eaves as windows'},
  slate: {slot: 'bitumen', measured: '#4c4846', why: 'the flat roofs (register: platte daken)'},
  dark: {slot: 'door', measured: '#262728', why: 'the open portieken and the gated passages behind their bars'},
  ochre: {slot: 'door', measured: '#5a3a28', why: 'the stained wooden house doors on the portiek landings (register: gebeitst)'},
  red: {slot: 'door', measured: '#6e2a22', why: 'palette name only: the red-brown doors beside the gated passages at the ends (south-w, north crops)'},
  blue: {slot: 'paint', measured: '#2f86a8', why: 'palette name only: the blue GEUZENHOF double door and the blue mailboxes at the gates (stack, north crops)'},
  bronze: {slot: 'paint', measured: '#5b4a2c', why: 'the bronze GEUZENHOF letters (register: bronzen letters) and the wrought-iron gate bars'},
  glass: {slot: 'glass', why: 'window glass'},
};
/** Lane blocks-hamers-granaat-20261207: Ph.J. Hamers' Jozef Israëlskade / Granaatstraat block (ordekaart 10772, 1925), one
 * palette for the four fronts. The 2025-07-14 recording crops are desaturated with a cyan cast (brick medians #8d928c-#939290
 * sunlit, #746b63 in shade; door #a6c7cf); the brick drawn dark red-brown at that lightness, as the contact sheet reads it. */
const HAMERS_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#634a3f', why: 'the dark brown brick (S chords _01406/_01400 #8d928c-#90887e sunlit with a cyan cast, w06-347 #746b63 in shade); #7f675c (measured through the cast) read #907061 in the ?engine=own oblique, lighter and greyer than the dark brown of the photos, so darkened to read ~#6e5244 (lane gap-colours-20261207)'},
  greyBrick: {slot: 'brick', measured: '#574842', why: 'palette name only: the dark header courses, the rowlocks over the corner arches, the links\' parapet coping'},
  stone: {slot: 'stucco', measured: '#c8c2b6', why: 'the light plaster inside the loggias (shaded in every crop)'},
  frame: {slot: 'frame', measured: '#ece8de', why: 'the white window frames and the attic lights\' diamond glazing'},
  white: {slot: 'frame', measured: '#ece8de', why: 'palette name only: the thin white canopies over the doors'},
  blue: {slot: 'door', measured: '#c5cfd2', why: 'the pale grey-blue double doors (S chord _01406 #a6c7cf with the cyan cast)'},
  slate: {slot: 'bitumen', measured: '#55524f', why: 'palette name only: the flat roof decks (3DBAG pieces under 10 degrees)'},
  red: {slot: 'roofTile', measured: '#6f6460', why: 'the grey-red pantile edge over the eaves and the pier caps'},
  glass: {slot: 'glass', why: 'window glass'},
};
/** Lane blocks-walenkamp-tasman-20261207: H.J.M. Walenkamp's Het Westen complex (ordekaart 14373, 1913-16), one palette for the
 * three fronts. The sunlit 2025 Tasmanstraat crops carry a strong cyan cast (white render #8bebf2); measured on the overcast
 * Bontekoestraat crop 2025_10_02_09_32_34_00146 (render #eff0e9): brick #7a6053-#886f65. */
const WALENKAMP_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#82604f', why: 'the red-brown hand-moulded brick (walenkamp-bontekoestraat w01-282 piers #7a6053-#886f65; register 223020 "roodbruine handvormsteen")'},
  stone: {slot: 'stucco', measured: '#ebe9e2', why: 'the white rendered third storey, gables, bargeboards and cornices (w01-282 #eff0e9)'},
  red: {slot: 'roofTile', measured: '#b5634a', why: 'the orange pantile roofs and the tiled third storey of the set-back bays (register: "oranje dakpannen")'},
  pink: {slot: 'accent', measured: '#a8503a', why: 'the orange-red brick courses and portal arches'},
  ochre: {slot: 'accent', measured: '#c9a45c', why: 'the row of yellow brick squares under the first-floor sills (register: "in geel baksteen gemetseld vierkant motief")'},
  frame: {slot: 'frame', measured: '#ebe9e2', why: 'the white window and oriel frames'},
  dark: {slot: 'door', measured: '#2e3b33', why: 'the dark green doors (register: "donkergroene deuren")'},
  slate: {slot: 'slate', measured: '#7a6f75', why: 'the grey-mauve spandrel panels of the oriels (w04-12); #5a4e55 read near black in the in-game frame'},
  concrete: {slot: 'stone', measured: '#a9a7a0', why: 'the natural-stone sills and the sunken dots round the gable lights'},
  blue: {slot: 'bitumen', measured: '#4a4c4e', why: 'palette name only: the flat roof decks'},
  glass: {slot: 'glass', why: 'window glass'},
};
/** Lane blocks-lippits-israels-20261207: M.J.E. Lippits & N.H.W. Scholte's complex (ordekaart 10727, 1922), one palette for the
 * five fronts. The 2025 crops share Stuyt's cyan cast next door (white frames #aec9cc): brick #958f86-#a0948a neutral (mortar
 * excluded), drawn red-brown at that lightness a shade under Stuyt's. */
const LIPPITS_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#846659', why: 'the red-brown brick (lippits-israelskade w02-185/w03-185, lippits-ruysdaelkade w06-275: #958f86-#a0948a neutral, cast-corrected warm); first tint #8e7368 read pink-salmon in the ?engine=own frame beside the photos, darkened'},
  greyBrick: {slot: 'brick', measured: '#5e4a42', why: 'the darker patterned brick band under the eaves'},
  concrete: {slot: 'stone', measured: '#a7a59d', why: 'the concrete portiek platform and oriel sill bands'},
  frame: {slot: 'frame', measured: '#ebe9e2', why: 'the white window, door and stair-light frames'},
  dark: {slot: 'door', measured: '#2c4038', why: 'the dark green doors (w01-95, w06-275)'},
  stone: {slot: 'stucco', measured: '#e6e4dd', why: 'the white eaves box and the white roof boxes'},
  slate: {slot: 'roofTile', measured: '#55585a', why: 'the anthracite pantile roofs (lippits-hilligaert w02-95 #6c7c7d with the cyan cast)'},
  blue: {slot: 'bitumen', measured: '#4a4c4e', why: 'palette name only: the flat roof decks and risalit tops'},
  glass: {slot: 'glass', why: 'window glass'},
};
/** Lane blocks-stuyt-israels-20261206: J. Stuyt's Jozef Israëlskade blocks (1923), one palette for the four fronts. The 2025
 * recording crops are desaturated with a cyan cast (brick #858378-#8f8b82 neutral, white eaves #aae5e1): the brick is drawn as
 * the red-brown at their lightness, warmed by the grey concrete's cast (R x 1.14). */
const STUYT_TAGS: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#957a70', why: 'the red-brown brick (w05-185 crop #a9a196 neutral; cast-corrected #9d8680), drawn a shade darker on the camera-matched sheet'},
  greyBrick: {slot: 'brick', measured: '#6e4c40', why: 'the darker rowlock arches over the oval lights and the gate'},
  blue: {slot: 'brick', measured: '#4a4544', why: 'the two dark courses over the ground storey (crop #5d6261 in shade)'},
  concrete: {slot: 'stone', measured: '#a7a59d', why: 'the grey concrete portiek surrounds, balcony slabs and corbels, bay edges (crop #92aaa6 cyan cast)'},
  frame: {slot: 'frame', measured: '#ebe9e2', why: 'the white window and door frames'},
  dark: {slot: 'door', measured: '#2a3538', why: 'the dark blue-green doors (crop #5a7075 in shade)'},
  stone: {slot: 'stucco', measured: '#e4e2da', why: 'the white eaves box and the dormer fronts'},
  ochre: {slot: 'brick', measured: '#a48c68', why: 'the yellow header zigzag under the eaves, drawn as its average with the red brick'},
  red: {slot: 'roofTile', measured: '#8e4a3a', why: 'the red pantile roofs and dormer caps'},
  pink: {slot: 'paint', measured: '#e6e4dd', why: 'palette name only: the white painted balcony rails'},
  glass: {slot: 'glass', why: 'window glass'},
};
// Lane blocks-gratama-olympia-20261206: Gratama's H.A.G.A. complex (gemeentelijk monument 222149), five parts, one palette.
const GRATAMA_HAGA: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#776a64', why: 'the red-grey brick (register 222149 "rood/grauwe baksteen"): sunlit Simsonstraat crop w02-213 light grey-brown, shaded Olympiakade crops #5c5e5c-#616766 cold; a dull grey-brown between them, checked on the sun=camera sheets (wall 216 / 305 / 126)'},
  greyBrick: {slot: 'paint', measured: '#2e2a29', why: 'the ground storey painted dark brown under the white lintel (Olympiaweg crop w01-123 #242928-#313b39)'},
  pink: {slot: 'brick', measured: '#5a4f55', why: 'the purple brick of the inner streets\' top storey (register 222149), read darker than the brick below on w02-213'},
  ochre: {slot: 'brick', measured: '#b39a62', why: 'the narrow yellow brick bands and the gate stair strips (Turnerstraat gate w216)'},
  stone: {slot: 'stucco', measured: '#e9e6dc', why: 'white lintel, eaves, canopies, dormers, corbels, hatches and the sandstone keystone'},
  frame: {slot: 'frame', measured: '#ecebe4', why: 'the white window frames'},
  bronze: {slot: 'door', measured: '#6a2b23', why: 'the red-brown house doors (w04-305 #41312f in shade)'},
  gold: {slot: 'paint', measured: '#8c3a2c', why: 'the red-painted frames of the stair lights (palette name gold: copper is roof-class in the openings audit)'},
  red: {slot: 'roofTile', measured: '#9c4e3a', why: 'the red hollow concrete pantiles of the broken saddle roofs (w02-213)'},
  slate: {slot: 'bitumen', measured: '#5f6062', why: 'the flat roofs'},
  concrete: {slot: 'stone', measured: '#8b8780', why: 'the grey tiled coping, its studs and the granite bollards'},
  dark: {slot: 'paint', measured: '#1f2324', why: 'palette name only'},
  glass: {slot: 'glass', why: 'window glass'},
};

// Lane blocks-gulden-pijp-20261207: Gulden & Geldmaker's two Nieuwe Pijp blocks (gemeentelijk monument 222012), four parts, one palette.
const GULDEN_PIJP: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#8a6656', why: 'the red-brown brick in cross bond (register 222012 "roodbruine baksteen"), sunlit Tweede Van der Helststraat crop w05-258 of gulden-helst-noord'},
  greyBrick: {slot: 'brick', measured: '#5a3a33', why: 'the plinth of upright dark red brick (register 222012)'},
  pink: {slot: 'brick', measured: '#6b3a30', why: 'the dark-red ornamental brickwork round the pointed portieken (w01-258, w04-257)'},
  stone: {slot: 'stucco', measured: '#e9e7df', why: 'the white eaves boards, the canopies over the oriels\' ground storey'},
  concrete: {slot: 'stucco', measured: '#e9e7df', why: 'palette name only (dormer trim)'},
  frame: {slot: 'frame', measured: '#ecebe4', why: 'the white window frames and the hexagonal stair-light frames'},
  dark: {slot: 'door', measured: '#232a28', why: 'the near-black green doors of the north block (w01-258, w05-258)'},
  green: {slot: 'door', measured: '#2f5a3e', why: 'the green doors of the south block (gulden-helst-zuid w01-258, w04-257)'},
  blue: {slot: 'paint', measured: '#2d3b3a', why: 'the dark blue-green clapboard piers between the windows on the Tweede Van der Helststraat (w01-258)'},
  red: {slot: 'roofTile', measured: '#a8573d', why: 'the red pantiles (muldenpannen) of the mansard roofs'},
  slate: {slot: 'bitumen', measured: '#5a4d48', why: 'the flat tops of the mansards'},
  bronze: {slot: 'door', measured: '#6a2b23', why: 'palette name only (dormer rail)'},
  glass: {slot: 'glass', why: 'window glass'},
};

// Lane blocks-gulden-aurikel-20261207: Gulden & Geldmaker's Aurikelstraat rings in Amsterdam-Noord (ordekaart 14080, 14010, 14009), one palette.
// Measured on gulden-aurikel-zuid w01-77 (Wingerdweg, sunlit: brick #c9a58f, ground storey #888480) and w04-289 (Aurikelstraat, against
// the light: #473c3a, #27262c), set between the two.
const GULDEN_AURIKEL: Readonly<Record<string, SlotTag>> = {
  brick: {slot: 'brick', measured: '#8e5f56', why: 'the salmon-red brick of the upper storey (w01-77 sunlit, w04-289 shaded); #9c6a5a read a little orange in the ?engine=own frame (lane gap-colours-20261207), so the Nigellestraat rings\' overcast-hue tint'},
  greyBrick: {slot: 'brick', measured: '#5e5052', why: 'the dark purple-brown brick of the ground storey up to the door heads'},
  stone: {slot: 'stucco', measured: '#e6e8e4', why: 'the white eaves boards'},
  concrete: {slot: 'stucco', measured: '#eceeea', why: 'the white boarded fronts and cheeks of the dormer strips'},
  frame: {slot: 'frame', measured: '#eceee9', why: 'the white window and door frames'},
  dark: {slot: 'door', measured: '#26302f', why: 'the near-black green front doors'},
  green: {slot: 'frame', measured: '#46605f', why: 'the dark grey-green frames of the dormer lights'},
  red: {slot: 'roofTile', measured: '#96503c', why: 'the red-brown pantiles of the saddle roofs; #8a6a5c read brown in the ?engine=own frame, so the Nigellestraat rings\' pantile (aurikel w06-141, lane gap-colours-20261207)'},
  slate: {slot: 'bitumen', measured: '#4a5458', why: 'the dormer caps and the flat tops of the rear dormers'},
  glass: {slot: 'glass', why: 'window glass'},
};

// Lane blocks-gulden-nigelle-20261207: the two 1925 rings north of the Nigellestraat (ordekaart 14008, 14079), GULDEN_AURIKEL
// re-measured. The 2025 crops are glare-washed (mid-tone medians: fresia w03-167 upper brick #d3b29d sunlit, #a78f87 in the 2024
// overcast alt; ground storey #606068 overcast, #3b3332 shaded on w17-14; sunlit pantile aurikel w06-141 #b39b89, overcast
// #867e79), all the same hue family as the Aurikelstraat rows. The first rows' brick #9c6a5a read orange and their tile #8a6a5c
// brown in game: the brick is drawn cooler and pinker (the overcast crop's hue), the pantile a saturated red-brown (as
// KUIPERS_VEER's #9a4b36).
const GULDEN_NIGELLE: Readonly<Record<string, SlotTag>> = {
  ...GULDEN_AURIKEL,
  brick: {slot: 'brick', measured: '#8e5f56', why: 'the salmon-red brick of the upper storey (fresia w03-167 #d3b29d sunlit, #a78f87 overcast; drawn at the overcast hue, darker)'},
  greyBrick: {slot: 'brick', measured: '#574a4c', why: 'the dark purple-brown brick of the ground storey (w03-167 alt #606068, w17-14 #3b3332 shaded)'},
  red: {slot: 'roofTile', measured: '#96503c', why: 'the red-brown pantile saddle and hip roofs (aurikel w06-141 #b39b89 sunlit, washed by glare; drawn red-brown)'},
};

export const MATERIAL_SLOT_TAGS: Readonly<Record<string, Readonly<Record<string, SlotTag>>>> = {

  // Lane landmark-tone-20261201 (David, 2026-12-01, on the 475/476 frames: "these look a little ... overly white, no?").
  // Rectified Gemeente Amsterdam panoramas (CC BY 4.0) at the BAG front, white-referenced in the same crop; the city look (the
  // default) draws the `measured` colour here, and the same colours are set in the spec's materialOverrides for ?cityLook=0.
  // Ratios are per channel, sample / white reference. Crops: artifacts/landmark-tone/ (tools/wref.cjs, peak.cjs).
  'hoofdweg-wijdeveld-west': {
    brick: {slot: 'brick', measured: '#9a5d46', why: 'dark red-brown brick of Wijdeveld\'s Hoofdweg rows: camera-matched sheet (2025 panorama, sun behind the camera) reads #915941 on the west row; the east row is the same brick in shade'},
    bronze: {slot: 'roofTile', measured: '#8f6c55', why: 'the steep tile-hung roof face over the attic band (3DBAG draws it as wall) and the tile fascia: sheet #8a6951 in sun'},
    slate: {slot: 'roofTile', measured: '#7d6350', why: 'the flat top and back slope of the same tiled roof, seen from above'},
    sandstone: {slot: 'stucco', why: 'palette name only: the white posts of the glazed attic band and the corner block\'s white window band'},
    concrete: {slot: 'stone', measured: '#b4b0a4', why: 'grey concrete door piers, ledge and attic sill (2024-12-06 strip, overcast)'},
    green: {slot: 'door', measured: '#2f625d', why: 'the teal double front doors of the row (2024-12-06 strip)'},
    stone: {slot: 'paint', measured: '#9aa0a2', why: 'zinc caps of the roof vents'},
    dark: {slot: 'door', why: 'palette name only: vent flues, shop frames'},
    glass: {slot: 'glass', why: 'window glass of the small glazed bay over Hoofdweg 397-399 (lane gap-hoofdweg-20261208)'},
    frame: {slot: 'frame', why: 'white window frames'},
  },
  'hoofdweg-wijdeveld-oost': {
    brick: {slot: 'brick', measured: '#9a5d46', why: 'dark red-brown brick of Wijdeveld\'s Hoofdweg rows: camera-matched sheet (2025 panorama, sun behind the camera) reads #915941 on the west row; the east row is the same brick in shade'},
    bronze: {slot: 'roofTile', measured: '#8f6c55', why: 'the steep tile-hung roof face over the attic band (3DBAG draws it as wall) and the tile fascia: sheet #8a6951 in sun'},
    slate: {slot: 'roofTile', measured: '#7d6350', why: 'the flat top and back slope of the same tiled roof, seen from above'},
    sandstone: {slot: 'stucco', why: 'palette name only: the white posts of the glazed attic band and the corner block\'s white window band'},
    concrete: {slot: 'stone', measured: '#b4b0a4', why: 'grey concrete door piers, ledge and attic sill (2024-12-06 strip, overcast)'},
    green: {slot: 'door', measured: '#2f625d', why: 'the teal double front doors of the row (2024-12-06 strip)'},
    stone: {slot: 'paint', measured: '#9aa0a2', why: 'zinc caps of the roof vents'},
    dark: {slot: 'door', why: 'palette name only: vent flues, shop frames'},
    glass: {slot: 'glass', why: 'window glass of the small glazed bay over Hoofdweg 397-399 (lane gap-hoofdweg-20261208)'},
    frame: {slot: 'frame', why: 'white window frames'},
  },
  'hoofdweg-kramer': {
    brick: {slot: 'brick', why: 'grey-brown (red-brown in sun) brick of the Hoofdweg row, the staircase strips and the courses between the window bands (block-face strip 2024-12-06, 2025 panoramas)'},
    red: {slot: 'brick', why: 'palette name only: the dark brown brick of the Postjesweg corner\'s upper storeys and blank corner strip'},
    stone: {slot: 'stucco', measured: '#f8f6f0', why: 'the cream rendered panels of the window bands south of Hoofdweg 213: the overcast 2024-12-06 strip reads #a89d7e against brick #543d24 (yellow cast), the sunlit 2025 crops saturate to #cdcac1; drawn near-white (white frames and pale panels in the sunlit camera-matched sheet, wall-89-22m-3) so the city look keeps the bands pale'},
    concrete: {slot: 'stucco', measured: '#d2d0c8', why: 'the grey panels of the window bands from Hoofdweg 213 north (strip 2024-12-06 #b4b9a1 beside the cream #a89d7e of the south part); measured so the bands stay light grey'},
    sandstone: {slot: 'stucco', why: 'palette name only: white concrete canopies, door frames and the shop plinth of the Willem Schoutenstraat corner'},
    dark: {slot: 'door', why: 'palette name only: dark front doors and the backs of the portieks and shops'},
    frame: {slot: 'frame', why: 'white window frames'},
    slate: {slot: 'bitumen', why: 'flat bitumen roofs behind the parapets, drawn in the slate slot'},
  },
  'haarlemmerhof-molenwerf': {
    brick: {slot: 'brick', measured: '#4f3734', why: 'the dark purple-red brick (2022 overcast w19 thumbnail #55423e-#5a443e, 2018 dusk w30 #3a2a29-#433332; the first camera-matched render at #5a443e read lighter and browner than the sunlit 2025 w28 photo)'},
    stone: {slot: 'stone', measured: '#b5aa94', why: 'the cream stone bays, panel bands and window surrounds (w19 overcast #b1a48c; w28 sunlit reads bluish)'},
    white: {slot: 'frame', measured: '#d9d5c8', why: 'palette name only: the white window casements'},
    pink: {slot: 'paint', measured: '#e9e6de', why: 'palette name only: the white letters of the Kennedy Van der Laan sign (w19/w28), a cover on the cornice band'},
    copper: {slot: 'brick', measured: '#573945', why: 'palette name only: the purple-red brick of the north court and its wing ends (w02-358 2025 crop, median of the reddish pixels on the right wing #573945, the sheet photo #583844); lighter and more purple than the street fronts'},
    greyBrick: {slot: 'stucco', measured: '#6b605c', why: 'palette name only: the grey-brown cladding of the service recess (w30: 1.3x lighter, less red than the brick)'},
    bronze: {slot: 'brick', measured: '#5d6466', why: 'palette name only: the grey brick of the re-clad east end (w05 2025 #46585c-#485a5d in sun-shade)'},
    frame: {slot: 'frame', measured: '#4f5a3e', why: 'the olive window frames of the re-clad east end (w05)'},
    ochre: {slot: 'paint', measured: '#2f3331', why: 'palette name only: the dark parking podium walls (w01/w02/w11 crops)'},
    dark: {slot: 'paint', measured: '#2f3331', why: 'palette name only: dark frames of the service recess'},
    red: {slot: 'paint', measured: '#9c3a3c', why: 'palette name only: the red sun awnings (w05/w06/w08)'},
    green: {slot: 'paint', measured: '#5d6b45', why: 'palette name only: the grass on the podium deck'},
    concrete: {slot: 'bitumen', measured: '#8e908c', why: 'palette name only: the flat roofs'},
    slate: {slot: 'slate', measured: '#7f8385', why: 'the grey zinc hipped roofs (w19 #848990, w30 #7a7d7d)'},
    glass: {slot: 'glass', why: 'window glass'},
  },
  'molenwerf-2-10': {
    brick: {slot: 'brick', measured: '#4e403a', why: 'the dark brown brick (2019 overcast w15 thumbnail #423735-#463d38, browner than the Haarlemmerhof next door; the 2025 crops are back-lit, #2e3138 in shade)'},
    stone: {slot: 'stone', measured: '#c9c2b0', why: 'the cream window surrounds and the light podium walls (w03, w15)'},
    white: {slot: 'frame', measured: '#dcd9cf', why: 'palette name only: the white window casements'},
    concrete: {slot: 'bitumen', measured: '#a9a8a2', why: 'palette name only: the grey concrete balcony slabs (w03, w17) and the flat roofs'},
    canopyGlass: {slot: 'paint', measured: '#9fb2b8', why: 'palette name only: the glass balcony balustrades, hung in front of the wall like a cover, not windows in it'},
    bronze: {slot: 'paint', measured: '#8a8456', why: 'palette name only: the olive-gold steel of the pergola crowns and the balustrade rails (w03, w15)'},
    green: {slot: 'paint', measured: '#5d6b45', why: 'palette name only: the planted podium deck'},
    glass: {slot: 'glass', why: 'window glass'},
  },
  'herengracht-475': {
    stone: {slot: 'stone', measured: '#93897d', why: 'the weathered grey-buff sandstone front of 475. White reference: the fresh white trim of 473 in the same crop (cornice and rosette frieze, 85th-percentile pixels: 2023-02-20 #a9a495, 2023-01-16 #9f9a8e, 2022-04-25 #adad9b), drawn #e6e1d4. Piers 0.67-0.73, rusticated corner strips 0.57-0.66, spandrels 0.47-0.59, frieze 0.57-0.71 over the three overcast crops (TMX…002976_pano_0006_000195, …002937_pano_0009_000051, …002542_pano_0000_002566); the area-weighted front is 0.64/0.61/0.59 times the anchor. Was #cbc2a8 (0.88 of the white), which read pale cream beside the photo'},
    sandstone: {slot: 'stone', measured: '#6b6761', why: 'palette name only: the attic balustrade, pedestals, urns and the crest, dark weathered stone in every crop (attic 0.36-0.48, crest 0.34-0.40 of the 473 trim; entablature 0.42-0.56); drawn at 0.47 so the carving still reads'},
    brick: {slot: 'brick', measured: '#826b62', why: 'the dull brown brick of 473 (0.55-0.57/0.47-0.49/0.46-0.47 of its own white trim in the three crops: #5d4d45, #5a4942, #625449). Was #8a5a45, redder than the photo'},
    glass: {slot: 'glass', measured: '#5a6066', why: 'window glass: whole windows read 0.32-0.64 of the trim, panes alone 0.31-0.51 (dark interiors below, sky above); the renderer adds a constant sky tint to glass (landmarkShading.ts GLASS_SKY_TINT). #1e2022 drew 0.27 of the sunlit frames in game once measured glass lost its L 0.40 floor (lane dark-glass-20261202, house:frames pane / frame 25th / 95th percentile, photo 0.44), #2a2d30 drew 0.30; the in-game pane runs about 51 + 0.57 x the tint grey (of 247), so #5a6066 to meet the photo 0.44. Was #2f3a44, which read light blue'},
  },
  'herengracht-476': {
    stone: {slot: 'stone', measured: '#aa9e90', why: 'the grey stone pilasters, entablature, plinth and stoop. White reference: the broad white window frames and surrounds of 476 itself (80th-percentile stile pixels: 2023-02-13 TMX…002966_pano_0004_000123 #747068, 2024-12-03 b_20241203_0939_Track01_Sphere_00152 #738070), drawn #ece8dc. Pilasters 0.70-0.77/0.66-0.72/0.62-0.73, entablature 0.66-0.70/0.63-0.65/0.59-0.61, ground storey 0.71/0.66/0.62. Was #b9b5a6, with the red brick beside it read near white'},
    sandstone: {slot: 'stone', measured: '#908882', why: 'palette name only: the late-18th-century attic (relief panels, balustrades, pedestals, coping, urns), darker weathered stone: 0.59/0.56/0.57 (2023) and 0.63/0.61/0.61 (2024) of the frames'},
    brick: {slot: 'brick', measured: '#745d51', why: 'the dull brown brick panels between the pilasters: 0.51/0.44/0.42 (2023 strips) and 0.47/0.34-0.37/0.30-0.31 (2024 strip and panel) of the frames, mean 0.49/0.40/0.37. Was #6e4238 (0.47/0.28/0.25), far redder than the photo'},
    glass: {slot: 'glass', measured: '#1e2022', why: 'window glass: windows read 0.38-0.42 (upper) and 0.26-0.34 (bel-etage) of the frames; near-black base under the renderer sky tint (see herengracht-475 glass). Was #2f3a44, which read light blue-grey'},
  },
  'de-walvis': {
    concrete: {slot: 'stucco', measured: '#9aa4a6', why: 'palette name only: the pre-weathered zinc cladding of walls and roof, a light blue-grey; sunlit median #9fabab in the 2022-04-21 corner panorama TMX7316010203-002533_pano_0003_001456 (the 2024 crops carry a blue cast, #95bcc1 sunlit, #586e7b shade). Smooth sheet, so the stucco cell, not brick'},
  },
  'kleine-trippenhuis': {
    stone: {slot: 'stone', measured: '#c5c7c5', why: 'the painted front: a light neutral grey. In both overcast crops (2023-02-20 TMX…002973_pano_0000_000115, 2023-01-13 TMX…002930_pano_0002_000000) the wall (#757776-#7d7a78, #686869-#6a6a6b) is as bright as the peak of the white window frames of Kloveniersburgwal 28 beside it (#736e6b, #686764) but neutral where they are warm (1.02/1.08/1.10); the thin frames lose ~10 % to blur, so drawn neutral at 0.92 of the authored white. A first pass at #d4d5d2 rendered in game at 1.0 of the neighbour frame peak and cool (#b1b8b9), so it was lowered to #c5c7c5. Was #e9e6dc, the frame white itself, so the frames vanished into a cream front'},
  },
  'felix-meritis': {
    stone: {slot: 'stone', measured: '#bfb8a9', why: 'the light grey sandstone front (Keizersgracht 324). White reference: the white window frames (85th-percentile pixels, 2023-02-13 TMX…002971_pano_0001_000066 #adb0a6/#b2b5af, 2022-12-15 TMX…002865_pano_0023_000104 #a2b7b4/#9bb2b7), drawn #efe9db. Upper wall 0.78/0.74/0.74 (2023) and 0.76/0.76/0.78 (2022, in shade); ground storey 0.96/0.93/0.89 of the ground windows (2023, low sun) and 0.79/0.78/0.77 (2022); frieze 0.98/0.94/0.92. Drawn 0.80/0.79/0.77. Was the palette #cfc2a6, more yellow than the photo'},
  },
  // Sweep, same lane: models whose builder drew a dark stone from the panoramas, which the city look's unmeasured stone
  // rule (palette.ts cityStoneTint: lightness floored at 0.62, then 45 % into the city sandstone) lifted to a pale cream;
  // `measured` draws the builder's colour as is (cityMeasuredStoneTint). Drawn-before values from stone-scan.ts. Only stone
  // at HSL L >= 0.5 is lifted: darker stone is kept as authored (cityLook.ts STONE_KEEP_BELOW_L), and a measured tag would
  // draw it ~12 % lighter (hex / STONE_CELL_MEAN), so the dark stones (Trippenhuis #7c7870, De Uitkijk, Tolhuis, the
  // fire station, the Verzetsmonument stele) stay untagged.
  'munttoren-amsterdam': {
    // Lane landmark-r6-20261202, round 2: rectified data.amsterdam.nl crops of BAG pand 0363100012168045 (front.ts; artifacts/landmark-r6/fronts/
    // munttoren3 = the Muntplein (north-east) face of the tower, mt-270 = the west gable of the Muntgebouw with the stage above it), per channel
    // against white sash frames in the same frame (lref.cjs, anchor #ece8dc). Sunlit and backlit frames (2024-12-11, 2025-06-30) only checked the in-frame ratios.
    greyBrick: {slot: 'stone', measured: '#8a8a87', why: 'palette name only: the octagonal stone stage (munttoren-builder.ts `stageStone`: the 13-24 m parts, their bands and window surrounds). Neutral grey about as light as the tower brick, not pale cream (drawn #cfc5ae, 1.7x the brick before). Stage box 520,1050-780,1280: 2025-06-16 01685 #888985 (0.59 of the white frames 860,1700-980,1800), 2025-06-19 01215 #919093 (0.62); west face 2023-01-13 TMX…002932_pano_0004_000010 (box 462,805-500,840 against the gable window mullion 748,800-758,1010) 0.55, 2025-06-19 01579 0.59. Stage / tower brick L 0.96-1.16 in all six Muntplein frames.'},
    ochre: {slot: 'brick', measured: '#968579', why: 'palette name only: the brick of the round tower (munttoren-builder.ts `towerBrick`, parts w751698384 and w751683819), a muted grey-brown. Box 520,1350-780,1620 against the white frames: 2025-06-16 01685 #9a8a7b (0.60), 2025-06-19 01215 #9b8982 (0.60), lower shaft 700,1650-790,1800 #8b7b6d-#99867d; 2025-01-08 00321/00322 (backlit, dim white) #988b77/#89775f agree. Drawn #b5614d (orange-red) before.'},
    sandstone: {slot: 'stone', measured: '#99938b', why: 'palette name only: the Muntgebouw dressings (munttoren-builder.ts `dressing`: eaves bands of the brick parts, window surrounds on them, the band under the stage), grey-buff sandstone, darker than the shared pale `stone` (#cfc5ae drawn), which keeps only the lantern posts, rods and finial base (0.85 of white). West gable against the sash mullions: 2023-01-13 TMX…002932_pano_0004_000010 bands 480,889-580,897 and 600,1052-690,1062 #8e8a84 / #9e978e (0.60 / 0.65 of the mullion 748,800-758,1010); 2025-06-19 01579 bands 600,1068-760,1080 and 600,898-760,915, quoin block 765,975-795,998, cornice 620,745-990,762 at 0.58 / 0.67 / 0.63 / 0.73 of the mullion 894,920-902,1050 (hue from 2023, the 2025 frame has a cyan cast). 1.4-1.55x the Muntgebouw brick in both frames.'},
    brick: {slot: 'brick', measured: '#87655c', why: 'the 1887 Muntgebouw brick around the tower (the compound parts), deeper red-brown than the tower: west gable box 580,915-660,950, 2023-01-13 #7b5550 (0.40 of the gable window mullion) and 2025-06-19 01579 box 705,950-760,1050 #916566 (0.47 of the sash mullion 894,920-902,1050); the Muntplein side reads 0.50-0.55 (#7f7268-#977b6e). Drawn #b5614d before, the same lightness but orange.'},
  },
  'nieuwe-kerk': {
    // Lane landmark-r6-20261202: the south chapels behind the museum shop (BAG edge facing 161°, artifacts/landmark-r6/fronts/nieuwe-kerk4, front.ts),
    // per channel against the shop's white sash frames in the same frame (lref.cjs, anchor #ece8dc). The builder draws the banded brick-and-stone
    // walls as one `brick`, so the tag is the banded wall as a whole (brick courses with stone bands), not the brick alone.
    brick: {slot: 'brick', measured: '#7b6a5b', why: 'the banded chapel walls between the windows, a grey-brown: 2021-03-08 TMX…002033_pano_0000_000363 boxes 828,1170-872,1360 and 1050,1167-1089,1367 #77645c / #867366 (0.45 / 0.51 of the frames 711,1467-772,1617); 2025-01-08 b_20250108_1349_Track19_Sphere_00198 boxes 823,1208-867,1371 and 1094,1208-1127,1371 #7d674e / #746c58 (0.46 / 0.47 of 731,1470-785,1600). 2025-06-16 reads 0.36 and the sunny 2020/2022 frames 0.42-0.49 on the shaded box. The stone transept front shares the slot and reads lighter (#978774, 2021). Drawn #b5614d (orange-red) before.'},
    sandstone: {slot: 'stone', measured: '#978974', why: 'palette name only: the transept (nieuwe-kerk-builder.ts `transeptStone`, part w747911439), buff-grey sandstone ashlar, about 1.2x lighter than the chapels. Same frames and white references as `brick`: 2021-03-08 TMX…002033_pano_0000_000363 boxes 1172,1155-1239,1367 and 1250,1155-1320,1367 #978774 / #a49a89 (0.59 / 0.67); 2025-01-08 b_20250108_1349_Track19_Sphere_00198 same boxes #94866c / #8f7f60 (0.58 / 0.55). The lower wall behind the shop (1180,1450-1300,1550) reads 0.42-0.53, weathered darker; the sunny 2020-04-21 frame clips. Drawn as the chapels\' orange brick (#b5614d) before round 1 and grey-brown #8b7867 after it.'},
  },
  // Orange sweep, lane landmark-r6-20261202 round 3: canal-belt landmarks whose brick still drew the untagged default
  // (#b5614d), read on rectified data.amsterdam.nl crops from across the canal (artifacts/landmark-r6/fronts/<dir>, front.ts),
  // per channel against white members of the same front in the same frame (lref.cjs, anchor #ece8dc, 85-93rd-percentile pixels).
  'huis-bartolotti': {
    brick: {slot: 'brick', measured: '#906759', why: 'the red brick between the white stone bands (Herengracht 170-172, fronts/bart-100, BAG 0363100012176355 facing 100°). Retagged after review: the first tag (#a67a6f, per-channel against the cream bands) washed the brick pink and flattened the band contrast. Now lightness from the band:brick ratio and hue from the wall itself. White: the 97th-percentile facade pixels (sash frames). 2023-03-20 TMX…003006_pano_0001_000000 piers 130,800-168,860 / 272,800-312,860 / 395,640-420,720 #684840 / #6a4d43 / #72544a (L 78-90), band 130,735-480,748 #959582 (L 148), white L 171: brick 0.47, band 0.86, brick:band 0.53; 2023-02-13 TMX…002966_pano_0004_000344 pier 204,675-233,725 #4e3730 (L 59), band 170,741-460,749 #6c6a5d (L 105), white L 120: brick 0.49, band 0.88, brick:band 0.53. Hue r:g:b 1.40:1:0.87 from the two piers. The hazy 2025-06-16 frame (cyan-cast bands, ratio 0.67) was not used. Drawn #b5614d (orange) before, then #bc8a7e.'},
    stone: {slot: 'stone', measured: '#cdc9bd', why: 'the white-painted stone bands, dressings and ornaments: 0.86 (2023-03-20) and 0.88 (2023-02-13) of the white in the same boxes as the brick tag, anchor hue. Was the cream default #cfc2a6 (drawn #cfc5ae), which halved the band contrast against the brick'},
  },
  'canals-museum': {
    brick: {slot: 'brick', measured: '#887870', why: 'the dark brown brick of Herengracht 386 (fronts/cm-90, BAG 0363100012176537 facing 90°). White: the painted window surrounds of the same front, which may be a shade off white, so the true brick is if anything darker. 2023-01-16 TMX…002936_pano_0002_000031 pier 530,550-590,663 #7d6b5f (0.48 of 426,410-450,520); 2023-02-13 TMX…002966_pano_0004_000211 pier 503,570-550,663 #897b75 (0.54 of 398,415-418,525); 2023-02-20 TMX…002976_pano_0004_000094 pier 543,550-570,663 #92847d (0.58 of 440,410-465,520). The sunny 2022-04-22 and 2023-03-27 frames and the tree-hidden 2025 frame were not used. Drawn #b5614d (orange) before.'},
  },
  'anne-frank-house': {
    brick: {slot: 'brick', measured: '#7d6c62', why: 'the dark brown brick of Prinsengracht 263 (fronts/afh-280, BAG 0363100012169583 facing 280°). White: the painted cornice 170,405-420,425 (60th-percentile pixels, branches excluded). 2023-02-27 TMX…002985_pano_0022_000125 band 175,585-420,610 and pier 240,620-260,760 #7c6c60 / #71655d (0.47 / 0.44); 2023-03-06 TMX…002990_pano_0016_000050 same boxes #8a786e / #786d69 (0.53 / 0.48); 2024-11-21 b_20241121_1354_Track03_Sphere_00094 0.51-0.52 (warm haze, #8d784f). The 2022 and 2025 frames are behind the tree. Drawn #b5614d (orange) before.'},
  },
  'rode-hoed': {
    brick: {slot: 'brick', measured: '#7a6b67', why: 'the dark brown brick of Keizersgracht 102 (fronts/rh-120, BAG 0363100012167695 facing 120°). White: the painted "Rode Hoed" name board, 85th percentile (the letters fall below it). 2023-02-20 TMX…002980_pano_0000_000043 piers 700,760-725,840 and 405,750-430,850, spandrel 560,870-600,920: #736460 / #70645c / #776a64 (0.44 / 0.44 / 0.47 of 560,678-700,702); 2023-03-20 TMX…003006_pano_0000_000605 piers 728,760-752,840 and 432,760-460,840, spandrel 590,870-620,920: #82736e / #7d7068 / #83756e (0.51 / 0.49 / 0.52 of 600,678-740,702). The tree in front is leaf-off in both; the sunny 2023-02-13, flared 2024-11-21 and overexposed 2025-06-16 frames were not used. Drawn #b5614d (orange) before.'},
  },
  'rembrandt-house': {
    brick: {slot: 'brick', measured: '#7c766c', why: 'the weathered grey-brown brick of Jodenbreestraat 4 (fronts/rb-35, BAG 0363100012182907 facing 35°). White: the window frames, 95th percentile of a window box. 2025-06-17 recording_2025-06-17_08-04-10_03573 brick 305,420-330,470 / 600,415-640,450 / 300,580-330,620 #7a7470 / #77716a / #726c6a (0.50 / 0.49 / 0.47 of 340,450-400,560); 2025-07-03 recording_2025-07-03_04-36-25_00402 300,420-330,470 / 600,430-640,460 / 310,590-330,630 #7e7c6d / #8d8471 / #787367 (0.53 / 0.57 / 0.50 of 340,480-400,600, white near clipping so if anything high). The dusk 2025-01-08 frame (0.32-0.42, red cast) was not used. Drawn #b5614d (orange) before.'},
    stone: {slot: 'stone', measured: '#dcd8cd', why: 'the sandstone storey bands, arches, cornice and door and window dressings, near white in the photos: band rows (median across 300-700) 2025-06-17 L 137-146 against white 149 (0.93) and brick 70 (brick:band 0.50); 2025-07-03 bands clip at 246-249 against brick 126-142 (brick:band 0.51-0.57). Was the cream default #cfc2a6 (drawn #cfc5ae), which halved the band contrast'},
  },
  kattenkabinet: {
    brick: {slot: 'brick', measured: '#846b58', why: 'the brown brick of Herengracht 497 (fronts/kk-193, BAG 0363100012168340 facing 193°). White: the cream window surrounds, 95th percentile. 2023-01-11 TMX…002925_pano_0002_000400 piers 388,500-405,640 and 740,500-765,640, spandrel 300,455-700,470 #856a58 / #96755f / #8e6e59 (0.47 / 0.53 / 0.50 of 640,480-740,620); 2024-12-03 b_20241203_0939_Track01_Sphere_00925 pier 766,500-785,640 and spandrel 300,463-520,484 #7a6c58 / #715d4e (0.47 / 0.42 of 640,490-760,640). Leaf-off tree in front; the 2025-06-16 frames are behind leaves. Drawn #b5614d (orange) before.'},
  },
  'willet-holthuysen': {
    brick: {slot: 'brick', measured: '#7d6c5b', why: 'the brown-grey brick of Herengracht 605 (fronts/wh-164, BAG 0363100012171562 facing 164°). White: the window frames, 95th percentile. 2023-01-11 TMX…002925_pano_0009_000069 piers 378,450-425,580 and 810,450-860,580 #866f5f / #736256 (0.50 / 0.43 of 430,440-520,600); 2025-01-20 b_20250120_0926_Track30_Sphere_00022 piers 392,450-448,600 and 837,450-888,600 #806d56 / #756852 (0.48 / 0.45 of 455,440-530,620). The low-sun 2023-02-06 and leafy 2025-06-19 frames were not used. The grey stone dressings of the centre bay read at the brick level (0.49-0.58) in these boxes, so the stone slot is left for a closer crop. Drawn #b5614d (orange) before.'},
  },
  'huis-aan-drie-grachten': {
    brick: {slot: 'brick', measured: '#765c4f', why: 'the dark red-brown brick of Oudezijds Voorburgwal 249 (fronts/hd-284, BAG 0363100012168466 facing 284°). White: the window frames, 95th percentile of 575,540-660,700. 2025-01-08 b_20250108_1349_Track14_Sphere_00136/00137 piers 543,740-572,800 / 433,740-458,800 / 660,560-690,600: #755941 / #6d4d3a / #755a4e and #7b5647 / #6e523e / #785b4c (0.36-0.41); 2025-06-16 recording_2025-06-16_06-42-40_02178/02179 same boxes #79635a / #69574f / #806c66 and #7b665b / #6e5b53 / #826e66 (0.39-0.49). The flared 2025-06-30 frames were not used. Drawn #b5614d (orange) before.'},
  },
  waag: {
    brick: {slot: 'brick', measured: '#7e6e69', why: 'the weathered dark brick of the Waag, Nieuwmarkt 4 (fronts/wa-334, BAG 0363100012171850 facing 334°). White: the window frames, 95th percentile. 2025-01-14 b_20250114_1026_Track08_Sphere_00042 wall 600,450-650,520 / 330,450-390,520 / tower 770,500-830,640: #857e76 / #7f7269 / #7c675c (0.55 / 0.50 / 0.46 of 410,260-570,390); 2025-07-03 recording_2025-07-03_03-29-47_02882 / 02881 wall 600,640-650,700 and tower 780,600-840,700: #7a6867 / #85716f / #766563 (0.46 / 0.50 / 0.45 of 410,490-570,620; the box left of the arch is in the plane tree\'s shade there and was dropped). The low-sun 2025-01-08 frames were not used. Was the builder\'s own #8a4a39 (drawn #a85a45), close to the orange default.'},
  },
  agnietenkapel: {
    brick: {slot: 'brick', measured: '#837366', why: 'the brown-grey brick of the Agnietenkapel gable, Oudezijds Voorburgwal 231 (fronts/ag-117, BAG 0363100012180211 facing 117°). White: the door pediment and frames, 95th percentile of 400,660-540,720. Piers 330,490-384,620 and 575,490-640,620 beside the arched windows: 2023-02-13 TMX…002963_pano_0004_000016 #84736a / #87786f (0.51 / 0.53); 2023-03-06 TMX…002987_pano_0002_000071 #87766b / #8c7a6f (0.52 / 0.54); 2025-01-08 b_20250108_1349_Track16_Sphere_00107 #786955 / #796d5a (0.46 / 0.48). The 2025-06-30 frames are behind leaves. Drawn #b5614d (orange) before.'},
  },
  'brakke-grond': {
    brick: {slot: 'brick', measured: '#796962', why: 'the dark brown-grey brick of the Brakke Grond, Nes 45 (fronts/bg-298, BAG 0363100012168529 facing 298°, the square front). White: the window frames, 95th percentile. 2022-04-25 TMX…002542_pano_0003_000026 piers 853,410-880,510 / 948,410-978,510 / 1035,410-1065,510 and spandrel 800,540-1060,560: #746965 / #736963 / #746a68 / #6d625f (0.43-0.47 of 885,405-945,520); 2025-01-14 b_20250114_1026_Track16_Sphere_00023/00024 piers 363,450-392,540 / 453,450-484,540 / 548,450-577,540: #7a6960 / #7f6c62 / #806f67 and #7b635a / #796460 / #786660 (0.45-0.49 of 395,445-450,550). The 2022-12-15 frame is in low sun and the 2025-06-30 frames are behind leaves with the white clipped. Drawn #b5614d (orange) before.'},
  },
  'huis-marseille': {
    stone: {slot: 'stone', measured: '#776a59', why: 'ONE DATE, MEDIUM TRUST. The grey sandstone fronts of Keizersgracht 399-401 (the builder already draws the fronts, pilasters, bands and neck gables as stone; brick is only the side and rear shells). fronts/hm-274, BAG 0363100012172340 facing 274°. White: the painted white front of the neighbour, 85th percentile of 700,600-750,700, in the same shade as the stone. 2025-06-16 recording_2025-06-16_04-42-37_00811 / 00812, ground-storey stone 440,820-460,880 and 300,860-345,890 (590,860-640,900 in 00811): #84725f / #6b5f51 / #6b5e52 and #877262 / #6c5f53 (0.41-0.50). The only other date, 2024-11-21, is in low sun behind the tree trunk with the white clipped. Was the cream default #cfc2a6 (drawn #cfc5ae).'},
  },
  maagdenhuis: {
    brick: {slot: 'brick', measured: '#88705f', why: 'the dark brown brick of the Maagdenhuis, Spui 21 (fronts/md-345, BAG 0363100012167925 facing 346°, the Spui front). White: the window frames, 95th percentile of 400,420-480,600. Piers between the first-floor windows 320,450-390,590 / 500,450-570,590 / 860,450-950,590: 2022-04-22 TMX…002538_pano_0000_001523 #896f59 / #866c58 / #836f5f (0.49-0.50); 2022-06-27 TMX…002628_pano_0000_000250 #826c5d / #7c665b (0.46-0.48; the third pier is in shade, 0.41); 2025-06-30 recording_2025-06-30_05-16-46_00981 / 00982 #8d7869 / #977c6c / #8a7670 and #887164 / #957869 / #85716e (0.50-0.55). The 2025-01-20 frames clip the white and were not used. Drawn #975c49 (orange) before.'},
  },
  noorderkerk: {
    brick: {slot: 'brick', measured: '#827263', why: 'the dark brown brick of the Noorderkerk south-east arm on the Noordermarkt (fronts/nk-122, BAG 0363100012177304 facing 122°). White: the sash of the low annex window, 95th percentile (680,590-745,700 in 2022, 590,770-660,900 in 2024). Wall between the tall arched windows and beside them: 2022-04-25 TMX…002542_pano_0006_000346 260,480-310,690 / 420,420-490,680 / 120,420-160,700 #7b695e / #806c5e / #847063 (0.47-0.50); 2024-11-21 b_20241121_1354_Track02_Sphere_00137 305,520-355,720 / 460,460-510,700 / 190,540-225,700 #7e715f / #847766 / #8d7c6e (0.50-0.55). The 2025-06-16 frames clip the white; the 2025-07-03 frame is behind leaves. Drawn #976d57 before.'},
  },
  'oude-lutherse-kerk': {
    brick: {slot: 'brick', measured: '#6b5c5a', why: 'the dark purple-brown brick of the Oude Lutherse Kerk, Spui (fronts/ol-324, BAG 0363100012165085 facing 324°). White: the frame of the right arched window, 70th percentile of 735,400-800,620 (the 95th clips green and blue in the June frames). Wall under the arched windows 400,560-480,640 and 650,560-720,640: 2025-06-16 recording_2025-06-16_04-42-37_01351 / 01352 #6b605c / #6b6361 and #695a57 / #6a5e5c (0.40-0.43); 2025-06-30 recording_2025-06-30_05-16-46_00744 / 00745 #6c5657 / #6a585c and #6f5955 / #6c5857 (0.39-0.40). The low-sun 2025-01-09 frames read darker and warmer (#524635-#5d5342, 0.31-0.36) and were not used. Drawn #b5614d (orange) before.'},
  },
  'brand-bij-ca': {
    brick: {slot: 'brick', measured: '#664d49', why: 'the dark purple-brown brick of the 1893 Damrak front (artifacts/landmark-r6/fronts2/brand-bij-ca-all, BAG 0363100012165746 facing 128°, picked by landmark-front.ts). White: the white bay-window frames, 95th percentile of one first-floor bay per frame. Piers between the bays, two boxes per frame, five overcast dates: 2019-01-15 TMX…001054_pano_0000_000552 #6b534d / #634f49 (0.38 / 0.36 of the white), 2020-02-14 TMX…001643_pano_0002_000167 #664a46 / #604944 (0.35 / 0.33), 2021-03-08 TMX…002031_pano_0003_000055 #694d4c / #614b48 (0.36 / 0.34), 2021-12-27 TMX…002357_pano_0005_000033 #684d49 / #685049 (0.35 / 0.36), 2025-01-08 b_20250108_1349_Track19_Sphere_00306 #5b3f29 / #654630 (0.29-0.32, dusk). Left out: 2022-12-14 (haze, 0.45-0.48) and the 2025 summer frames, whose white frames clip. Mean of the first four #664d49 at 0.35. Was the builder colour #7d4b40'},
    gold: {slot: 'stone', measured: '#c8c3b6', why: 'palette name only: the white stone oriels, their corbels and caps, the speklagen bands and pier quoins (brand-bij-ca-builder.ts draws them all as \'gold\'). The oriel apron below the first-floor window (305,452-380,467) against the brightest white of the same bay (95th percentile of 304,345-384,450): 2021-03-08 #c4baab (0.81), 2019-01-15 #c3c2b5 (0.83), 2020-02-14 #d1cdc1 (0.88); the frame stiles read 0.85-0.87. A light warm grey a step under the frames, not the frame white. Was #e8e6df'},
  },
  'amsterdam-museum': {
    brick: {slot: 'brick', measured: '#6d5d50', why: 'the dark brown brick of the Burgerweeshuis front on the Nieuwezijds Voorburgwal (artifacts/landmark-r6/fronts2/amsterdam-museum-w0, BAG 0363100012168198 facing 296°, picked by landmark-front.ts). White: the white window frames, 95th percentile of one first-floor window per frame. Piers between the windows, first floor and between storeys: 2022-04-22 TMX…002538_pano_0000_001570 #6f655a / #665e55 (0.44 / 0.41 of the white), 2023-01-13 TMX…002931_pano_0003_000035 #6f5d52 / #6b5b50 / #766154 (0.40-0.43), 2025-01-09 b_20250109_1300_Track10_Sphere_00084 #6c5b49 / #65594b (luminance-referenced, the frames read blue in shade; 0.39-0.40). Mean #6d5d50 at 0.41. 2025-06-30 has clipped white frames and is not used. Was the default brick #b5614d, orange against the photo'},
  },
  'hash-marihuana-hemp-museum': {
    brick: {slot: 'brick', measured: '#876c60', why: 'the brown brick of Oudezijds Achterburgwal 148 (artifacts/landmark-r6/fronts2/hash-marihuana-hemp-museum-w0, BAG 0363100012178837 facing 123°). White: the white window frames, 95th percentile of one first-floor window per frame. Piers between the first-floor windows: 2022-12-15 TMX…002862_pano_0004_000155 #8d7269 / #7f6760 (0.51 / 0.47 of the white), 2025-01-14 b_20250114_1026_Track06_Sphere_00091 #947364 / #7d6255 (0.52 / 0.44). Mean #876c60 at 0.49. The summer frames are behind leaves. Was the default #995342'},
  },
  'hemp-gallery': {
    brick: {slot: 'brick', measured: '#6d615d', why: 'the dark grey-brown brick between the white stucco dressings of Oudezijds Achterburgwal 130 (artifacts/landmark-r6/fronts2/hemp-gallery-all, BAG 0363100012171247 facing 123°). White: the white pilaster beside the piers, 90th percentile, in the same light (the shaded lower half in the sunny 2022 frame). Piers between the windows: 2017-03-29 #6d615b (0.43), 2019-05-10 #6c5f5a (0.42), 2021-01-25 #695c59 (0.41), 2021-12-27 #6b5f5d / #6d6462 (0.42 / 0.44), 2022-12-15 shade #6f645f / #726660 (0.44 / 0.45); 2025-01-14 reads 0.36-0.39 (#65574f / #60574e). Mean of the first five dates #6d615d at 0.43. Was the default #995342'},
    greyBrick: {slot: 'stone', measured: '#474747', why: 'palette name only: the rusticated dark grey stone ground floor of Oudezijds Achterburgwal 130 (hash-hemp-builders.ts, the base box; was \'dark\' #303b43, which read navy). Neutral grey between the arches against the same white pilaster as `brick`: 2021-01-25 #454448 / #414247 (0.29 of the white), 2019-05-10 #4a4b4a / #48474c (0.31-0.32). The wooden doors read darker still (0.21, one date) and are drawn \'dark\', not brick'},
  },
  'ons-lieve-heer-op-solder': {
    brick: {slot: 'brick', measured: '#786c62', why: 'the dark brown brick of Oudezijds Voorburgwal 40, the merchant-house front of the hidden church (artifacts/landmark-r6/fronts2/ons-lieve-heer-op-solder-w0, BAG 0363100012178021 facing 122°). White: the white window frames, 95th percentile of the first two upper windows per frame. Piers between the upper windows, two per frame: 2021-01-25 TMX…001981_pano_0000_000281 #7c7268 / #7c7066 (0.50 / 0.49 of the white), 2023-01-11 TMX…002927_pano_0014_000005 #746a62 / #746b64 (0.46 / 0.47), 2025-01-14 b_20250114_1026_Track04_Sphere_00022 #7b6b5a / #7b6c5d (0.47 / 0.48). Mean #786c62 at 0.48. The modern entrance building keeps its own colours. Was the default #995342'},
  },
  'oost-indisch-huis': {
    brick: {slot: 'brick', measured: '#86716a', why: 'the red-brown brick between the white stone bands of the Oost-Indisch Huis on the Kloveniersburgwal (artifacts/landmark-r6/fronts2/oost-indisch-huis-w0, BAG 0363100012165008 facing 121°). White: the white painted dormer, 95th percentile, same frame. Brick courses between the bands (rows picked from a luminance profile so no band is in the box), clear of the drain pipe: 2023-01-11 TMX…002927_pano_0011_000047 #846d63 / #84736a / #816d61 (0.48-0.51 of the white), 2023-03-13 TMX…002992_pano_0004_000000 #887469 / #8d746c (0.51 / 0.52, dusk). Mean #86716a at 0.50. The 2025 frames are sunlit and the white clips. The stone bands stay at their palette colour (thin and blurred, they read 0.75, an underestimate). Was the default #995342'},
  },
  'allard-pierson': {
    brick: {slot: 'brick', measured: '#64564f', why: 'the dark purple-brown brick of the former Nederlandsche Bank, north elevation (artifacts/landmark-r6/fronts2/allard-pierson-w0, BAG 0363100012165686 facing 353°). White: the cream-white top cornice, 95th percentile along its length, same frame. Piers between the first-floor arched windows, two per frame: 2022-12-15 TMX…002862_pano_0002_000003 #66554c / #66564f (0.38 of the white), 2019-01-14 TMX…001051_pano_0002_001890 #615655 / #645a58 (0.38 / 0.39). Mean #64564f at 0.38. Left out: 2025-01-20 (motion blur, 0.30). The window frames are grey, not white, and are not used. Was the default #995342'},
  },
  'sexmuseum-venustempel': {
    brick: {slot: 'brick', measured: '#766a65', why: 'the grey-brown brick of Damrak 18 (artifacts/landmark-r6/fronts2/sexmuseum-venustempel-w0, BAG 0363100012170952 facing 128°). White: the white stucco attic cornice, 92nd percentile; the white window frames of the next house in the same frame read the same white (within 5 %). Piers between the second-floor windows and the spandrel below them: 2021-03-08 TMX…002031_pano_0001_002348 #746461 / #716665 / #776965 (0.45-0.46 of the cornice, 0.47 of the neighbour frames), 2022-06-27 TMX…002629_pano_0001_000124 #796c65 / #746b67 / #7d706c (0.47-0.49). Mean #766a65 at 0.47. Was the default #995342'},
  },
  'christ-church-groenburgwal': {
    brick: {slot: 'brick', measured: '#9c7260', why: 'the red brick of the Episcopal church front on the Groenburgwal (artifacts/landmark-r6/fronts2/christ-church-groenburgwal-w0, BAG 0363100012171165 facing 117°). White: the white frames of the big gable window, 95th percentile, same frame. Wall either side of that window: 2023-02-13 TMX…002962_pano_0001_000103 #a47665 / #96725e (0.55 / 0.52 of the white), 2023-03-13 TMX…002992_pano_0001_000102 #a37564 / #8e6654 (0.54 / 0.47), 2023-03-20 TMX…002999_pano_0003_000077 #a97d6a / #976b5c (0.57 / 0.50). Mean #9c7260 at 0.53. The 2025 frames are behind leaves or sunlit. Was #a65a3c'},
  },
  'kleine-komedie': {
    brick: {slot: 'brick', measured: '#867265', why: 'the brown brick of Amstel 56 (artifacts/landmark-r6/fronts2/kleine-komedie-w0, BAG 0363100012171100 facing 355°). White: the thick white window surrounds, 90th percentile of one second-floor surround. Piers and the spandrel under the second-floor windows: 2023-02-27 TMX…002981_pano_0000_000007 #8e776d / #8b776d (0.53 of the white), 2025-01-08 b_20250108_1041_Track19_Sphere_00011 #806d5a / #806e61 (0.48 / 0.49). Mean #867265 at 0.51. 2024-12-11 b_20241211_0954_Track19_Sphere_00218 reads darker (#6d5a48, 0.40) and the 2025-06-19 frame clips the white; both left out. Was the default #995342'},
  },
  'pianola-museum': {
    brick: {slot: 'brick', measured: '#685b52', why: 'the dark brown brick between the red bands of Westerstraat 106 (artifacts/landmark-r6/fronts2/pianola-museum-w0, BAG 0363100012173588 facing 164°). White: the cream-white window frames, 92nd percentile of one first-floor window. Piers between the first-floor windows, rows clear of the red bands: 2021-03-17 TMX…002043_pano_0000_002438 #685a51 / #6b5b53 (0.40 of the white), 2022-01-27 TMX…002445_pano_0014_000016 #65594f / #695d53 (0.39 / 0.41). Mean #685b52 at 0.40. 2024-11-21 b_20241121_1354_Track02_Sphere_00311 reads 0.33 and is left out. The red bands keep their own slot. Was the default #995342'},
  },
  westerkerk: {
    // Lane landmark-r6-20261202: the Prinsengracht (west) front of the tower, rectified data.amsterdam.nl crops at 36 px/m
    // (artifacts/landmark-r6/fronts/westerkerk3/, front.ts --pand=0363100012174220 --facing=274; tools/lref.cjs). The tower was
    // restored 2023-24, so only 2024-11 onward counts, and its cleaned brick no longer matches the nave's (`brick`, untagged); the two camera systems disagree on hue (2024 warm, 2025 cool), so the
    // values below sit between them and the ratios inside each frame are what is trusted. The nave brick (`brick`) is read against the tower brick in the same frames (round 2); the nave dressings (`stone`) stay untagged.
    ochre: {slot: 'brick', measured: '#9c8878', why: 'palette name only: the tower brick shaft (westerkerk-builder.ts `towerBrick`), a muted brown, not orange-red: per-channel against a white frame, 2025-07-03 01176 (west face in shade, sharp) reads #908c85-#968e85 (boxes 200,1700-260,1900 and 410,1700-500,1900); 2024-11-21 00119 against the white scaffold sheet reads #c6a282-#c79e7f (hazy, inflated). Chroma 0.08-0.34 in every post-2024 frame against 0.57 drawn before. Tower brick is 1.42-1.53x brick L of the low house north of the tower in all three dated frames.'},
    greyBrick: {slot: 'stone', measured: '#75716b', why: 'palette name only: the tower dressings (westerkerk-builder.ts `towerStone`: quoins, string courses, window arches, the 40 m stone stage, its cornices and balustrades, clock surrounds). Neutral grey, 0.74x the tower brick L in 2025-07-03 01176 (quoin blocks 557,1667-573,1760; band 180,1611-520,1619), 0.82x in 2025-06-16 03137, 0.89-0.92x in the overexposed 2024-12-17 00017 and hazy 2024-11-21 00119; set at 0.81x of the brick above.'},
    brick: {slot: 'brick', measured: '#735f55', why: 'the uncleaned nave and transept brick (westerkerk-builder.ts `brick`), a dark muted brown, 0.61-0.79x the restored tower brick (`ochre` above) in the same Prinsengracht frames, where the transept gables show beside the tower (per channel against the tower brick box): 2025-06-16 03137 boxes 115,1505-160,1590 and 650,1510-800,1530 against 200,1250-265,1390 #7b6357 / #736555; 2024-11-21 00119 box 90,1520-135,1600 against 225,1380-285,1590 #5f5449; 2024-12-17 00017 boxes 60,1460-135,1570, 810,1475-865,1570, 645,1460-672,1530 against 225,1350-285,1500 #635b53 / #6a6459 / #736560. Drawn #b5614d (orange-red) before. The nave stone (`stone`) reads #9fa09a-#c9b09b on lit pilasters and columns, within ~5 % of what the city look draws, so it stays untagged.'},
  },
  'palace-on-the-dam': {
    // Lane landmark-tone3-20261202 (soot): re-read on the same rectified Dam-front crops, luminance-referenced (lref.cjs `lum`:
    // sample x L(#ece8dc) / L(pane peak), hue from the wall itself) because the 2025 crops carry a strong green-cyan cast. The
    // white reference is the pane peak: the palace windows hold white curtains, so the panes are the brightest member.
    // Boxes (rectified px, 38.8 px/m): pane peak 446,487-489,537; pilasters 514,475-545,737; panels 545,481-562,731; dentil
    // frieze 340,747-820,781; capital 511,425-549,469 (artifacts/landmark-tone3/palace/front/, tools/lref.cjs).
    sandstone: {slot: 'stone', measured: '#897f71', why: 'lane landmark-r6-20261202 split the pilasters out (greyBrick below) and lifted the walls 3 %: the wall panels between the pilasters read 0.47-0.52 of the pane peak in 2025-01-20 (00061/00062), 0.51-0.53 in 2025-06-16 (02314), 0.54-0.56 upper / 0.57 lower in 2022-06-27 (lref.cjs strips beside the windows), 0.03-0.04 above the pilasters in every crop. Round 3: the weathered grey-brown Bentheimer sandstone of the Royal Palace (walls, rusticated base and pilasters, 76 % of the model). Pilasters and wall panels between the upper windows read 0.45-0.52 of the pane peak in the overcast 2025-01-20 crops (b_20250120_0926_Track02_Sphere_00061/00062), 0.51-0.56 in the shaded 2025-06-16 crops (recording_2025-06-16_06-42-40_02314/02315) and 0.54-0.57 in 2022-06-27 (TMX7316010203-002628_pano_0000_000356, whose colour is neutral: pilaster #8f8277, panel #8b8077, base #827d71 lum-referenced). Drawn at 0.53 with the 2022 hue. Was #9e9079 (0.63), which still read a sunny tan beside the photo'},
    greyBrick: {slot: 'stone', measured: '#7e7569', why: 'palette name only: the pilasters of both orders (palace-dam-builder.ts `pilaster`). Medians of 27 px pilaster shafts (capitals excluded) against the pane peak: 0.44-0.48 in 2025-01-20 (00061/00062), 0.48-0.50 in 2025-06-16 (02314), 0.51-0.54 upper and 0.57-0.59 lower in 2022-06-27; the panels beside them 0.47-0.52 / 0.51-0.53 / 0.54-0.57. The step is small (pilasters 0.93-0.96 of the panels in the upper order, equal in the 2022 lower order) but consistent; drawn 0.92 of the walls (#897f71). Soot streaks make the shafts read darker than their median at a glance'},
    stone: {slot: 'stone', measured: '#6c655b', why: 'the soot: cornices, string courses, capitals, window surrounds and sash crosses (palace-dam-builder.ts `stone`). The dentil frieze under the main cornice reads 0.30-0.32 and the capitals 0.36-0.37 of the pane peak in the overcast 2025-01-20 crops, 0.43 and 0.48 in the shaded 2025-06-16 crops, against 0.45-0.56 for the walls; the sash crosses are dark grey-brown in every crop. Drawn 0.40 (a third of that darkness is the cornice shadow the slab does not cast). Was #a89b88, lighter than the walls, which turned every band and window frame into a pale line the photo does not have'},
    glass: {slot: 'glass', measured: '#b9bcbc', why: 'the panes: white curtains behind every window make the panes the lightest member of the front (0.83-1.0 of the pane peak, neutral-cool grey #777e82 raw in 2022-06-27 against walls at 0.55), so the stock blue pane read as dark holes. the in-game pane runs about 51 + 0.57 x the tint grey (of 247; herengracht-475 glass), so #b9bcbc, near the top of what a measured pane can reach, lands at ~0.64 of the frame white'},
  },
  bungehuis: {
    stone: {slot: 'stone', measured: '#9a8e7b', why: 'the grey natural-stone piers and fronts (80 % of the wall area), the builder colour from the rectified Gemeente Amsterdam panoramas (catalogue source); the city stone rule drew it #bbb3a3'},
  },
  trippenhuis: {
    stone: {slot: 'stone', measured: '#a39c8f', why: 'the lighter stone dressings (builder colour); drawn #b9b3a5 before'},
  },
  'oude-turfmarkt-139': {
    stone: {slot: 'stone', measured: '#a39886', why: 'the grey-beige stone of the Froger bank front (32 % of the wall area), builder colour; the city stone rule drew it #bbb3a2'},
  },
  blauwbrug: {
    stone: {slot: 'stone', measured: '#8f9493', why: 'the blue-grey hardstone piers, arches and deck faces (71 %), builder colour read from the boat panoramas TMX7316010203-000355_pano_0001_001567 and -000354_pano_0001_001572 (catalogue source); the city stone rule drew it #b3b2aa'},
  },
  vijzelbank: {
    stone: {slot: 'stone', measured: '#878985', why: 'the grey stone cladding of the former ABN bank (62 %), builder colour from the rectified panorama recording_2025-06-16_06-42-40_01588 (catalogue source); the city stone rule drew it #b4b2a9'},
  },
  // Lane landmark-tone3-20261202: rectified Gemeente Amsterdam panoramas (CC BY 4.0) at the BAG front, white-referenced in the
  // same crop (tools: artifacts/landmark-tone3/tools/lref.cjs, classify.cjs; crops artifacts/landmark-tone3/fronts/<id>/).
  keizersgrachtkerk: {
    stone: {slot: 'stone', measured: '#e0ded8', why: 'the white-painted plaster front (88 % of the model, keizersgrachtkerk-builder.ts `stone`). In the four 2023 crops (TMX7316010203-002958_pano_0001_000370, -002970_pano_0008_000076, -002976_pano_0002_000110, -002989_pano_0010_000024; BAG 0363100012177272 front) the plaster is the brightest member of the front and neutral (raw #91918b, #939591, #a6a8a7), as white as painted trim. Drawn just under the trim white #ece8dc. Was #d5cfbd, which the city stone rule drew #d2ccbb, a beige-grey the photo does not have'},
    brick: {slot: 'brick', measured: '#826d63', why: 'the brown-red brick of the gable field and the banded lower storeys: gable field 0.54-0.65/0.46-0.53/0.43-0.49 of the plaster (classify.cjs, three crops clear of the tree), times the drawn plaster #e0ded8. Was #986f5d drawn #a88271, a light salmon stripe'},
    glass: {slot: 'glass', measured: '#3c4042', why: 'window glass: the portal arch and side windows read 0.21-0.37 of the plaster; the in-game pane runs about 51 + 0.57 x the tint grey (of 247; herengracht-475 glass), so #3c4042 for ~0.33. Was the stock pane, light blue'},
  },
  singelkerk: {
    brick: {slot: 'brick', measured: '#685a4f', why: 'the dark brown brick of Singel 452, the church house on the canal (the church itself stands hidden in the block). White reference: its own white window frames (92nd-percentile pixels). Piers 0.43-0.46 of the frames in the overcast 2025-01-09 crops (b_20250109_1300_Track05_Sphere_00257/00258: #746658, #766858, #6c6156 per channel x #ece8dc), 0.50 in 2023-03-13 (TMX7316010203-002996_pano_0008_000020, #837267). A first pass at #75675b drew 0.49 of the frames in game (house frame at the 2023-03-13 pose), so it was lowered 10 % to meet the overcast 0.44. Was #9a5240, which the city brick rule drew #b5614d, bright orange-red'},
    glass: {slot: 'glass', measured: '#2c3033', why: 'window glass: the lower panes read 0.29-0.39 of the frames in all five crops (the upper ones mirror the sky). #3a3e41 drew 0.40 of the frames in game, so #2c3033 for ~0.35. Was the stock pane, light blue'},
  },
  'de-balie': {
    brick: {slot: 'brick', measured: '#81645a', why: 'the red-brown brick walls and stepped gables of the former Huis van Bewaring (theater-builders.ts drew them in `stone` until this lane). White reference: the white dormer frames in the same crop (85th-percentile pixels); brick-class pixels (classify.cjs: r > 1.15 g and b) over the front (BAG 0363100012168684, Kleine-Gartmanplantsoen). Overcast 2022-12-14 TMX7316010203-002857_pano_0005_000076 0.56/0.45/0.41 (#84685b), 2023-02-27 TMX…002985_pano_0003_000435 0.53/0.42/0.40 (#7e6157); the sunlit 2022-04-22/-26 crops read 0.67-0.72 (frames partly shaded by the dormer hoods). Was the pale palette stone #cfc2a6, drawn #cfc5ae: the whole building read as a cream stone block'},
    stone: {slot: 'stone', measured: '#a49c8b', why: 'the sandstone dressings: bands, window surrounds and mullions, the portal, gable copings and the dormers. Low-saturation pixels lighter than the brick: 0.71/0.71/0.72 (#a7a69e, 2022-12-14) and 0.65/0.60/0.55 (#998b79, 2023-02-27) of the dormer frames; warmer cream in the sunlit crops. Was #cfc2a6 drawn #cfc5ae'},
    glass: {slot: 'glass', measured: '#2c3033', why: 'window glass of the rectangular mullioned windows (lane landmark-r6-20261202 replaced the round-headed `dark` holes): the lower panes read 0.30-0.45 of the white dormer frames in the overcast 2022-12-14 / 2023-02-27 crops; same base as the Singelkerk panes (#2c3033 drew ~0.35 of the frames in game)'},
  },
  'de-bijenkorf': {
    stone: {slot: 'stone', measured: '#c5b8a6', why: 'the buff-grey sandstone piers, bands and cornices of the 1914 Damrak front. White reference: the white window frames in the same crop (90th-percentile pixels; the panes mirror a bright sky, so the reference runs a little high). Piers 0.75-0.84 per channel x #ece8dc: #c6b097, #c6ac91 (2025-06-16 recording_2025-06-16_06-42-40_01831/01834, warm low sun), #c9c1b4, #c6c3bc (2025-07-03 recording_2025-07-03_03-29-47_02582/02583, overcast cool). Was #cfc2a6 drawn #cfc5ae'},
    brick: {slot: 'brick', measured: '#826e63', why: 'the dull brown brick panels between the piers: #947c6d, #967c6c, #94827c, #928481 in the same four crops (0.55-0.58 of the frames), 0.69 of the stone piers. Drawn at #947e72 the panels read 0.80 of the piers in game (eye frame at the 02582 pose), so lowered to #826e63 to keep the brick/stone step of the photo. Was #9a5240, which the city brick rule drew #b5614d, an orange-red the front does not have'},
  },
  // Round 2, same lane: landmarks still on the default palette stone #cfc2a6 (city stone rule draws it #cfc5ae, ~0.85 of
  // white). Measured only where a rectified front gave an agreeing reading in at least two crops (artifacts/landmark-tone/r2/,
  // tools/lref.cjs: per-channel sample / white member x #ece8dc).
  tuschinski: {
    stone: {slot: 'stone', measured: '#766560', why: 'the brown-grey glazed stone and tile front of the 1921 theatre (91 % of the model). White reference: the white window frames of the neighbour west of it on Reguliersbreestraat in the same rectified crop (BAG 0363100012168188 north front). Towers 0.41-0.53 and the upper wall 0.38-0.51 of that white in three crops (2022-04-22 TMX7316010203-002537_pano_0000_000577, 2022-12-15 TMX…002858_pano_0000_000014, 2022-12-15 TMX…002865_pano_0002_000017; the 2025 crop is clipped and left out); per-channel mean #776560. Was the palette #cfc2a6, drawn #cfc5ae, a cream theatre where the photo is dark brown-grey. The model also uses this colour for the Reguliersdwarsstraat rear, which is a lighter grey-buff brick: the front wins'},
    // Lane tuschinski-20261201: the rebuilt model's rear (Reguliersdwarsstraat) parts, from the brief crop of
    // recording_2025-06-19_03-28-47_01697 (artifacts/landmark-briefs/tuschinski/w02-193.jpg), which has a blue evening cast:
    // the grey-buff brick reads #6e8395 there, so the samples are corrected per channel by brick / neutral (x1.25 r, x0.8 b).
    green: {slot: 'accent', measured: '#6e9f95', why: 'palette name only: the turquoise glazed tile of the two lettered diamond panels on the rear wall (median #62a3bd and #588a99 in two samples, corrected #7aa398 and #6e8a7b)'},
    red: {slot: 'door', measured: '#935236', why: 'palette name only: the four orange-brown doors at the foot of the rear wall (median #765243, corrected #935236); the poster panels on the front pedestals share the name'},
  },
  'pathe-city': {
    stone: {slot: 'stone', measured: '#b8a88e', why: 'the tan brick front on Kleine-Gartmanplantsoen (75 % of the model). White reference: the white frames of the neighbour north of it in the same crop (BAG 0363100012174390). Wall 0.71-0.80 of that white in the two crops clear of the trees (2024-12-11 b_20241211_0954_Track09_Sphere_00073, 2025-07-14 recording_2025-07-14_06-43-08_00192), per-channel #b4a48a-#c5be78. Was the palette #cfc2a6, drawn #cfc5ae (~0.85)'},
  },
  'eden-hotel': {
    brick: {slot: 'brick', measured: '#a17d67', why: 'the tan-orange brick of the hotel front: median brick pixel of the 2019-11-11 panorama cut at the hotel (house:frames likeness photo); 2018 rectified w05-6 #775e54 has the same hue'},
    red: {slot: 'brick', measured: '#957973', why: 'the dull purplish red-brown brick of the striped corner building: the 2021 north chord, where it reads #6c5853 beside the hotel at #755e5e, scaled by the same capture ratio to the hotel tone'},
    greyBrick: {slot: 'brick', measured: '#79584a', why: 'palette name only: the brown brick of the 1899 house beside the entrance (2021 #6a5a51) and of the canal houses round the block'},
    pink: {slot: 'brick', measured: '#57443d', why: 'palette name only: the dark brown brick of the Amstelstraat wing, the slot and the relieving arches (2022 w01-185)'},
    stone: {slot: 'stone', measured: '#e3d7bd', why: 'the cream stone courses, sills, window surrounds, copings and pinnacles (2021 #a08f79 overcast)'},
    ochre: {slot: 'stone', measured: '#d2bd8f', why: 'palette name only: the buff tile bands and panels (2021 #9b8e7c overcast)'},
    sandstone: {slot: 'stone', measured: '#a7a59e', why: 'the grey stone first storey and piers of the hotel and the canopy soffit (2021 #797670)'},
    concrete: {slot: 'stucco', measured: '#ece8de', why: 'palette name only: the white attic, consoles, keystones, courses, cornices and plaster ground storeys, and the canopy letters'},
    blue: {slot: 'stone', measured: '#5e5a55', why: 'palette name only: the dark stone plinths, sills and copings and the striped building ground storey (2021 #373230 in shade)'},
    frame: {slot: 'frame', measured: '#efece4', why: 'the white window frames'},
    bronze: {slot: 'door', measured: '#64291f', why: 'palette name only: the red-brown sashes, doors, shop bays, tile diamonds and lunette tiles, and the red spandrel panels of the slot (2021 #48423d, #6e585b)'},
    glass: {slot: 'glass', measured: '#343e47', why: 'window glass and the dark open entrance passage'},
    green: {slot: 'paint', measured: '#4b4e50', why: 'palette name only: the dark grey canopy and fascia, metal bay, posts and iron rails (2021 north chord #333431)'},
    gold: {slot: 'accent', measured: '#c9a24a', why: 'the gold logo squares and the Amstelstraat lettering'},
    slate: {slot: 'slate', measured: '#66676a', why: 'the flat and pitched roofs, the oriel cap and the gable roofs'},
    copper: {slot: 'slate', measured: '#7d8b77', why: 'the green copper cap of the tower'},
    dark: {slot: 'frame', measured: '#3a332e', why: 'the near-black window frames and bars of the striped building and the Amstelstraat front (2021 chord mullions #36332e-#423c36)'},
  },
  'kweekschool-zeevaart': {
    brick: {slot: 'brick', measured: '#7d5345', why: 'the red-brown brick of the Prins Hendrikkade front, pavilions and corner (overcast crop w02 #4a3a2c), authored lighter for the game light; #8a5a48 read orange beside the photo in the blind judge'},
    stone: {slot: 'stone', measured: '#bab29e', why: 'the greyish stone bands, sills, surrounds, gables, balcony, dormers and the centre relief; #cbc3ad read near-white beside the photo in the blind judge'},
    sandstone: {slot: 'stone', measured: '#a59c88', why: 'palette name only: the darker stone of the cornice, niche panels and pedestal (crop cornice #5e5b4a in shade)'},
    slate: {slot: 'slate', measured: '#4a5157', why: 'the slate roofs behind the gables (crop #1a272c), authored lighter'},
    glass: {slot: 'glass', measured: '#2f3a44', why: 'window and door glass'},
    frame: {slot: 'frame', measured: '#e8e4da', why: 'the white cross-window frames and transoms'},
    dark: {slot: 'door', measured: '#5a3424', why: 'palette name only: the varnished brown doors of the pavilions and the double portal (crop #2b1708), authored lighter'},
    bronze: {slot: 'paint', measured: '#2d2f30', why: 'palette name only: the black iron balcony rail and the wall anchors'},
  },
  'passage-central': {
    brick: {slot: 'brick', measured: '#9a5a48', why: 'the red brick of the Prins Hendrikkade front and the shell (2025 sunlit aimed view #f6c3af-#d8b3a4 washed out, 2021 overcast #5f4f4b-#604d45), authored between them'},
    stone: {slot: 'stone', measured: '#d9cdb4', why: 'the cream stone bands, window surrounds, cornice, balconies, dormers and crest (2025 sunlit band #f7d3bd, 2021 overcast cornice #847f78); also the cream-painted Nieuwendijk-side shopfronts'},
    greyBrick: {slot: 'stone', measured: '#a3a49f', why: 'palette name only: the grey stone ground storey, piers and archivolts (2025 #697173, 2021 #4d4c4e in shade); #8a8b87 read too dark beside the 2025 photo on the review sheet'},
    slate: {slot: 'slate', why: 'the roof skin behind the cornice and the 3DBAG roofs'},
    glass: {slot: 'glass', why: 'window glass, the arched windows and the passage screen'},
    frame: {slot: 'frame', measured: '#e6e2d8', why: 'the white window frames and transoms'},
    bronze: {slot: 'paint', measured: '#2a2c2d', why: 'palette name only: the black wrought-iron balconettes'},
    dark: {slot: 'door', measured: '#4a4f52', why: 'palette name only: the dark grey steel frame of the passage portal (2025 #5b6265)'},
    red: {slot: 'brick', measured: '#4b4440', why: 'palette name only: the dark brick of the Nieuwendijk-side houses (2019 and 2025 crops)'},
    white: {slot: 'paint', measured: '#e0d8c4', why: 'palette name only: the white basement door and window sills'},
    ochre: {slot: 'paint', measured: '#7a4a2a', why: 'palette name only: the varnished timber shop window on the Nieuwendijk side (2025)'},
  },
  sluyswacht: {
    brick: {slot: 'brick', measured: '#3c3e43', why: 'the black-painted brick of all four walls and both gables (2021 overcast crops #393b3f NW, #3d3e44 NE; the 2025 dusk crop reads #252623)'},
    red: {slot: 'roofTile', measured: '#5f5440', why: 'palette name only: the weathered dark brown pantiles with moss. Luminance from the 2021 overcast NW crop (w02-313.alt.jpg roof #4d4844 against its white eave board #c0c3bc, scaled to the authored white #e2ddd2: #5a5450), hue from the 2025 dusk crop (w02-313.jpg roof #484127); was #74593f, which read warm and light against the black walls in the r19 blind'},
    frame: {slot: 'frame', measured: '#e2ddd2', why: 'the white window frames and glazing bars (2021 #948d7e overcast, 2020 #fcf6ed in sun)'},
    concrete: {slot: 'paint', measured: '#e2ddd2', why: 'palette name only: the white-painted eave boards, verge boards and kneelers, and the lantern glass'},
    green: {slot: 'paint', measured: '#3e4a4c', why: 'palette name only: the dark-green shutters beside the upper windows (2017 #384849-#3d4c4d)'},
    dark: {slot: 'door', measured: '#33393b', why: 'palette name only: the dark painted door leaves, shutter panels under the lower windows, hoist hatch, dormer top and lantern'},
    white: {slot: 'paint', measured: '#efebe2', why: 'palette name only: the white painted de Sluyswacht lettering'},
    stone: {slot: 'stone', measured: '#8e8c86', why: 'the grey stone door step on the street'},
    glass: {slot: 'glass', why: 'window glass'},
  },
  'damrak-37': {
    stone: {slot: 'stone', measured: '#8e8a7e', why: 'the mid-grey weathered ashlar front, bay, gable and cornice. No sunlit patch in any crop, so white-referenced: stone over the white window frames of the same crop (2025 #5b594a / #918c74 = 0.63-0.64 per channel, 2018 overcast #4d4c47 / #757570 = 0.64-0.66) times the authored frame white #ddd6c6 gives #8b897f and #928d7f; their mean. Was #a39d91, which read cream in the r19 blind'},
    sandstone: {slot: 'stone', measured: '#7d796f', why: 'palette name only: the two round reliefs on the bay parapet, a step darker than the wall (2025 #58523e, 2018 #463b3b; the wall ratio applied to the white-referenced stone)'},
    slate: {slot: 'slate', measured: '#4a4f54', why: 'the grey slate mansard behind the cornice (2025 #292821, 2018 #333134), authored lighter'},
    glass: {slot: 'glass', why: 'window glass, the shop window and the door field'},
    frame: {slot: 'frame', measured: '#ddd6c6', why: 'the cream-painted window frames and glazing bars (2025 #867f67 in shade, 2018 #636258)'},
    dark: {slot: 'door', measured: '#2c2926', why: 'palette name only: the dark door leaves and lower panels of the glazed entrance (2025 #0c0801, 2018 #1a1311)'},
    concrete: {slot: 'paint', measured: '#cfcac0', why: 'palette name only: the two painted mullions of the bay arched window, kept out of the frame class for the openings gate'},
    bronze: {slot: 'paint', measured: '#3a3c3a', why: 'palette name only: the dark metal ball and finial on the dormer spire and the corner pinnacle'},
  },
  'bulldog-first': {
    stone: {slot: 'stucco', why: 'white-plastered front (b_20250114_1026_Track02_Sphere_00186), not stone'},
    blue: {slot: 'paint', why: 'navy painted mural ground and fascia on the ground storey, sign rim'},
    gold: {slot: 'paint', why: 'painted mural, fascia lettering and sign face, not metal'},
    pink: {slot: 'paint', why: 'painted mural'},
    ochre: {slot: 'paint', why: 'painted mural'},
    copper: {slot: 'paint', why: 'painted mural and blue neon lettering, not metal'},
    bronze: {slot: 'paint', why: 'painted brown window frame and the bulldog head on the sign'},
    concrete: {slot: 'paint', why: 'painted window flower boxes'},
    sandstone: {slot: 'paint', why: 'the bulldog sign muzzle and lantern lights, painted'},
  },
  'in-t-aepjen': {
    dark: {slot: 'paint', why: 'tarred black timber storey, beams and hood (recording_2025-06-30_05-16-46_01845)'},
    copper: {slot: 'paint', why: 'weathered blue-grey timber lap boards, not metal'},
    green: {slot: 'paint', why: 'the darker weathered lap boards'},
    greyBrick: {slot: 'paint', why: 'timber window posts and sill boards'},
    sandstone: {slot: 'paint', why: 'cream painted timber shopfront pilasters'},
    gold: {slot: 'paint', why: 'cream script lettering on the glass'},
    bronze: {slot: 'paint', why: 'black sign rim, bracket and GULPENER lettering'},
  },
  'erotic-museum': {
    bronze: {slot: 'paint', why: 'black painted sign board behind the neon'},
  },
  condomerie: {
    brick: {slot: 'brick', measured: '#84706d', why: 'the purple-brown brick of Warmoesstraat 141 (artifacts/landmark-r6/fronts2/condomerie-w0, BAG 0363100012171794 facing 314°). White: the white window jamb beside the pier, 60th percentile of a 3-5 px strip (the glass beside it is brighter than the frames in these frames, so a whole-window percentile is not used). Piers between the second-floor windows and the wall left of them: 2021-12-27 TMX…002357_pano_0004_000064 #7c6f6a / #7c6f68 (0.49 of the white), 2021-03-08 TMX…002031_pano_0003_000156 #8b7570 / #8b736d (0.52-0.54). Mean #84706d at 0.51. The 2025 frames clip the white. Was the builder colour #9a6553'},
    sandstone: {slot: 'stucco', why: 'cream painted timber shopfront'},
    bronze: {slot: 'paint', why: 'black painted iron railings'},
    gold: {slot: 'paint', why: 'painted fascia letter'}, blue: {slot: 'paint', why: 'painted fascia letter'},
    ochre: {slot: 'paint', why: 'painted fascia letter'}, pink: {slot: 'paint', why: 'painted fascia letter'},
    copper: {slot: 'paint', why: 'painted fascia letter, not metal'}, greyBrick: {slot: 'brick', why: 'dark brick relieving arches, frieze shadow and plinth'},
  },
  'red-light-secrets': {
    sandstone: {slot: 'stucco', why: 'white-painted ground storeys'},
    red: {slot: 'glass', why: 'shop windows lit red behind the glass'},
    pink: {slot: 'paint', why: 'red neon sign'},
  },
  'banana-bar': {
    brick: {slot: 'paint', why: 'brick front painted near-black (recording_2025-06-30_05-16-46_01565)'},
    sandstone: {slot: 'paint', why: 'painted window panels, drawn plain'},
    copper: {slot: 'paint', why: 'painted window panels, drawn plain'},
    bronze: {slot: 'paint', why: 'black sign boards and iron rail'},
    gold: {slot: 'paint', why: 'painted banana and sign border'},
    concrete: {slot: 'paint', why: 'painted steel roller shutter'},
  },

  'american-hotel': {
    slate: {slot: 'roofTile', why: 'red-orange clay tiles on the Leidseplein roofs (ref-se-sun.jpg), not slate'},
    sandstone: {slot: 'brick', why: 'the buff Jugendstil walls are yellow-buff brick with stone dressings (ref-se-sun.jpg); the shell walls are most of this material'},
    ochre: {slot: 'paint', why: 'striped awning canvas and lettering, painted, not brick'},
  },
  'uilenburger-synagoge': {
    slate: {slot: 'roofTile', why: 'mansard with a tiled roof (uilenburger-synagoge-research.json, historic photo)'},
  },
  'straat-museum': {
    ochre: {slot: 'paint', why: 'painted mural patch on the NDSM hall front'},
    pink: {slot: 'paint', why: 'painted mural panel, not render'},
  },
  pllek: {
    red: {slot: 'paint', why: 'Pllek is stacked shipping containers: painted corrugated steel, not brick'},
    ochre: {slot: 'paint', why: 'painted shipping container'},
  },
  'rem-eiland': {
    red: {slot: 'paint', why: 'REM-eiland: red-painted steel platform and legs, not brick'},
  },
  'faralda-crane-hotel': {
    red: {slot: 'paint', why: 'painted steel crane cab, legs and stair, not brick'},
  },
  'sea-palace': {
    red: {slot: 'paint', why: 'red-lacquered pontoon hull and columns of the floating restaurant, not brick'},
  },
  'joods-verzetsmonument': {
    dark: {slot: 'stone', why: 'a stele of polished black stone (builder header, Gemeente Amsterdam panoramas), not painted joinery'},
  },
  'handelsbank-singel-250': {
    sandstone: {slot: 'stone', measured: '#a99c86', why: 'warm grey-beige Bentheimer sandstone of the bank fronts, lit (Gemeente Amsterdam panoramas w01-10, w02-104; blind review read #a99c86 lit, #8c8170 in shade); the city look drew it cream'},
    stone: {slot: 'stone', measured: '#7f7b74', why: 'grey granite plinth, the rustication joints and the festoon panels (w01-10, w03-103)'},
    brick: {slot: 'brick', measured: '#5e4a42', why: 'brown brick of the Herengracht houses and backs on the rest of the pand (recording_2025-06-16_04-42-37_01130, b_20241203_0939 sphere 00352)'},
    greyBrick: {slot: 'brick', measured: '#34353a', why: 'dark grey-painted brick of the neighbouring Herengracht house (w09-280, 2025)'},
    pink: {slot: 'stone', measured: '#e4e0d4', why: 'palette name only: the white stucco front of Singel 258 (w11-102)'},
  },
  'holland-casino-amsterdam': {
    ochre: {slot: 'stone', measured: '#8a5a3a', why: 'mid-brown timber of the deck, pergola rafters and lattice screens (w03-257, w07-252; blind review #8a5a3a); the look drew it pale orange'},
    concrete: {slot: 'stone', measured: '#d6d6d4', why: 'cool light-grey tiles of the set-back storey and the drum, and the white banners (w03-257, w04-245)'},
    bronze: {slot: 'accent', measured: '#b08a4a', why: 'bronze-gold HOLLAND CASINO letters on the roof edge (w03-257)'},
    brick: {slot: 'brick', measured: '#8a4c3c', why: 'red-brown brick of the 1890s houses on the north-east arm of the pand (recording_2025-07-14_05-25-22_01977, _01963)'},
    sandstone: {slot: 'stone', measured: '#e3dcc4', why: 'cream stucco bands, sills, cornices and dressings of those houses (same panoramas)'},
    greyBrick: {slot: 'stone', measured: '#6f7378', why: 'palette name only: grey stone plinths and basements of the arm (_01963)'},
    green: {slot: 'frame', why: 'palette name only: the dark timber slats of the lattice screens (w03-257); was dark'},
    pink: {slot: 'stone', measured: '#b7ad9a', why: 'palette name only: beige-grey stone front of the arched-entrance building at the arm\'s north-east end (_01977)'},
  },
  'mauritskade-61': {
    red: {slot: 'roofTile', why: 'red-brown tiled roofs over the wings and middle range (w01-59, w08-329); palette red, not brick'},
    concrete: {slot: 'stone', why: 'cream-painted timber eave and brackets (w01-59)'},
    brick: {slot: 'brick', measured: '#5a4038', why: 'dull dark purple-brown brick (w01-59 rectified, w08-329 2025: #5e4038-#6a4a40; blind reviews 2026-11-15: the palette brick read oxblood, #6e5044 still drew orange-red lit)'},
    sandstone: {slot: 'stone', measured: '#a8a596', why: 'light grey stone lintels, sills, string courses and reveals (w08-329 2025; blind review 2026-11-15: #c9bea4 drew cream-yellow)'},
    dark: {slot: 'frame', measured: '#2a302a', why: 'green-black window frames, repainted for the hotel (mk61-front 2022, mk61-nw 2024)'},
    glass: {slot: 'glass', measured: '#2e3438', why: 'dark glazing in deep reveals (mk61-nw 2024; the palette glass read pale blue)'},
  },
  'houthavenkade-26': {
    ochre: {slot: 'brick', why: 'palette name only: the orange brick of the east Haparandaweg block (w01-2, 2025_09_29_07_54_42_00183)'},
    stone: {slot: 'brick', why: 'palette name only: the dark grey-brown brick of the Houthavenkade townhouses (w02-182)'},
    concrete: {slot: 'stucco', why: 'pale grey render and concrete of the gate building and the flat roofs (w06-320)'},
    sandstone: {slot: 'stucco', why: 'white floor slabs of the gate building and the white bands of the west range (w06-320, w03-272)'},
  },
  'politiebureau-raampoort': {
    concrete: {slot: 'brick', measured: '#5e6670', why: 'palette name only: the blue-grey brick water plinth on the Singelgracht (TMX7316010203-000205_pano_0000_000212/213)'},
  },
  'roode-leeuw-damrak': {
    ochre: {slot: 'brick', why: 'palette name only: the darker brick of the relieving arches over the second-floor windows (w02-134)'},
    slate: {slot: 'roofTile', measured: '#5e4a42', why: 'red-brown tiles of the schilddak (w02-134)'},
    sandstone: {slot: 'stucco', why: 'white-painted clerestory and fascia of the 1935 terrace (w02-134)'},
    bronze: {slot: 'paint', why: 'black-painted ironwork: balcony railings, terrace mullions and rail, letter frame, flag poles'},
    canopyGlass: {slot: 'glass', why: 'leaded coloured upper lights of the first-floor windows (w02-134)'},
  },
  spiegelhof: {
    ochre: {slot: 'brick', why: 'palette name only: the red-brown brick of the 1917-19 office between its stone pilasters (w04-299, w06-297)'},
    concrete: {slot: 'stone', why: 'palette name only: the grey granite of the office base and the arcade columns (w04-299, w01-298)'},
    sandstone: {slot: 'stone', why: 'light Bentheimer-coloured pilasters, quoins, cornices and pediments of the office (w04-299)'},
    slate: {slot: 'slate', why: 'dark grey roofs and the set-back roof storey of the wing (w01-298)'},
    dark: {slot: 'door', why: 'dark entrance doors in the portico and the arcade shop mullions (w10-298)'},
    bronze: {slot: 'paint', why: 'black-painted window frames of the granite base and the cellar-light bars (w04-299)'},
  },
  'de-kroon-rembrandtplein': {
    sandstone: {slot: 'stucco', why: 'white-painted render of the plein front, the pavilion and the tower (w02-176, w05-177)'},
    concrete: {slot: 'bitumen', why: 'flat roofs of the pavilion and the blocks behind'},
    ochre: {slot: 'door', why: 'oak side door at the west end of the arcade (w02-176)'},
    canopyGlass: {slot: 'glass', why: 'the winter garden glazing, reflecting the sky (w02-176)'},
    bronze: {slot: 'paint', why: 'black-painted cast iron: balcony rails, roof rail and finials, letters, the entrance name board'},
  },
  'kadijksplein-17-18': {
    slate: {slot: 'bitumen', why: 'flat roofs over the 1915-1923 storey and the towers (register: plat dak)'},
    sandstone: {slot: 'stone', why: 'sandstone block surrounds and balcony consoles of the two Kadijksplein entrances (w03-301, register)'},
    white: {slot: 'paint', why: 'white-painted timber balconies and balcony-door surrounds of the front towers (w03-301)'},
    red: {slot: 'door', why: 'varnished oak double doors of the entrances and the portico (w03-301, register: blank houten deuren)'},
    dark: {slot: 'paint', why: 'dark painted name boards on the front towers (w03-301) and the cellar lights'},
    gold: {slot: 'accent', why: 'gilt letters ZEEMANS-HUIS and ANNO 1856 (w03-301, register)'},
    concrete: {slot: 'stone', why: 'grey concrete cap band, penthouse frame and its light railing on the south-east tower, the portico plinth (w01-31)'},
    bronze: {slot: 'paint', why: 'black-painted iron area railings (w03-301, register: ijzeren hekwerk)'},
  },
  'technische-school-meeuwenlaan': {
    slate: {slot: 'roofTile', why: 'smoked (gesmoorde) Roman pantiles on the hipped roofs (register 200704; w05-280, w01-3), not slate'},
    greyBrick: {slot: 'brick', why: 'dark brick plinth under the yellow brick walls (w05-280, w01-3)'},
    dark: {slot: 'bitumen', why: 'flat roofs and the roof playground of the 2001 wing (orthophoto)'},
    stone: {slot: 'stone', why: 'tile sills (tegellekdorpels, register) and the granite entrance steps (register: granieten toegangsbordes)'},
    concrete: {slot: 'frame', why: 'painted timber boxed gutters and dormer cheeks (register: houten bakgoten, houten dakkapellen), the white METROPOLIS board'},
    copper: {slot: 'door', why: 'blank oak double door of the former main entrance (register, w15-3); palette name only'},
    bronze: {slot: 'paint', why: 'iron letters TECHNISCHE SCHOOL and METROPOLIS, door stiles, the brown posts of the 2001 glazing (register, w15-3, w03-168)'},
    red: {slot: 'door', why: 'red painted double car door of the auto workshop (w16-93), not brick'},
    canopyGlass: {slot: 'glass', why: 'roof lights on the Meeuwenlaan wing and the workshop roof glazing (w05-280, w17-3)'},
    green: {slot: 'glass', why: 'green-tinted glazing of the 2001 wing ground storey (w03-168)'},
    pink: {slot: 'paint', why: 'cream stripes of the panel cladding on the 2001 wing, re-clad about 2024 (w03-168, w10-168); palette name only'},
    blue: {slot: 'paint', why: 'pale blue stripes of the panel cladding (w10-168)'},
    sandstone: {slot: 'paint', why: 'silver stripes of the panel cladding, its metal coping and the galvanised roof-playground fence (w03-168); palette name only'},
    ochre: {slot: 'paint', why: 'ochre stripes of the panel cladding (w04-286, w10-168)'},
  },
  'school-marnixstraat-2': {
    red: {slot: 'brick', why: 'palette name only: the red brick courses and window heads of the banded fronts (w02-112)'},
    ochre: {slot: 'brick', why: 'palette name only: the patterned buff brick tympana and frieze (w02-112, w06-112)'},
    sandstone: {slot: 'stucco', why: 'white-painted cornice, consoles and gable copings (w02-112)'},
    slate: {slot: 'roofTile', why: 'dark grey tiled roofs (w03-21, w04-292)'},
    dark: {slot: 'door', why: 'green-black school door (w06-112)'},
  },
  'oranjekerk-pijp': {
    ochre: {slot: 'brick', why: 'palette name only: the redder brick of the window arches and reveals (w01-256, w07-255)'},
    slate: {slot: 'slate', why: 'the tower spire and the ridge-turret needle are grey slate (r9/tower-ne.jpg, w15-345)'},
    red: {slot: 'roofTile', why: 'weathered red-brown pantiles on every pitched roof and the dormers (w13-300, w15-345, w06-255; r9 call)'},
    greyBrick: {slot: 'brick', why: 'palette name only: the darker purple-brown brick of the parsonage round corner bay (w03-165)'},
    white: {slot: 'paint', why: 'the light painted posts and cornice of the ridge turret (w15-345)'},
    gold: {slot: 'accent', why: 'gilt clock rings, hands, ball and star on the tower (tower-ne-zoom.jpg)'},
    concrete: {slot: 'paint', why: 'palette name only: the grey painted eaves fascia of the porch (w06-255)'},
    dark: {slot: 'door', why: 'the dark church doors (w07-255, w06-255)'},
  },
  'westerdoksdijk-215': {
    brick: {slot: 'brick', why: 'grey-brown brick of the loggia-grid front and the low frame on Westerdoksdijk (w01-275)'},
    ochre: {slot: 'brick', why: 'palette name only: red-brown brick of the two balcony blocks and the low piece on Westerdoksdijk (w01-275)'},
    red: {slot: 'brick', why: 'red-brown brick of the east quay fronts and the short east wall (w04-104, w05-96); palette red'},
    sandstone: {slot: 'brick', why: 'palette name only: buff brick front with the loggia stack on the east quay (w04-104)'},
    greyBrick: {slot: 'brick', why: 'grey-brown brick of the lattice plinth, the punched-window tower and the courtyard walls (w02-5, w06-86)'},
    blue: {slot: 'brick', why: 'palette name only: dark brown brick of the slit-window tower (w02-5)'},
    bronze: {slot: 'brick', why: 'palette name only: grey brick of the south street fronts (w03-185); also the balcony-block parapets'},
    gold: {slot: 'brick', why: 'palette name only: pale buff brick of the 12-storey tower and the pale corner (w03-185)'},
    pink: {slot: 'brick', why: 'palette name only: dark brown brick of the short east wall (w07-91)'},
    concrete: {slot: 'paint', why: 'palette name only: grey concrete terrace and balcony slabs and copings (w01-275)'},
    green: {slot: 'paint', why: 'palette name only: dark terrace balustrades and loggia back walls (w01-275), not green'},
    stone: {slot: 'stucco', why: 'palette name only: pale loggia interiors and front doors on the north street (w02-5)'},
    copper: {slot: 'frame', why: 'red window frames on the east quay (w04-104), not copper'},
    dark: {slot: 'frame', why: 'dark plinth glazing frames, doors and passages (w01-275, w02-5, w03-185)'},
    slate: {slot: 'bitumen', why: 'flat bitumen roofs, not slate'},
  },
  'krasnapolsky': {
    greyBrick: {slot: 'brick', why: 'palette name only: pale grey brick piers and attic of the Damstraat wing (wall 129, recording_2025-06-16_06-42-40_02261)'},
    concrete: {slot: 'stone', why: 'weathered precast concrete fascias, canopy and parapet brackets of the Damstraat wing'},
    bronze: {slot: 'stone', why: 'palette name only: dark grey granite-clad columns under the Damstraat wing, not bronze'},
  },
  'parnassusweg-220': {
    concrete: {slot: 'stone', measured: '#aeab9c', why: 'the board-marked in-situ concrete of the 1975 kantongerecht tower and wings: rectified 2024 east crop w03-87 shaded #95a094-#99a497, sunlit #a8b1a1 (cool cast of the panorama), 2024 south crop of the tower #afb4a1; the photo reads warm light grey, so drawn #aeab9c (cast removed) and kept out of the city stone range'},
    white: {slot: 'paint', why: 'palette name only: white building-site hoarding boards and the E sign panel'},
    frame: {slot: 'frame', why: 'dark grey aluminium window frames'},
    dark: {slot: 'glass', why: 'palette name only: the dark glazed stair strips in the slots and the recessed doors'},
  },
  'strawinskylaan-10': {
    white: {slot: 'stucco', measured: '#e6e9e8', why: 'the white enamelled panels of the 1988 block: blown out in the sunlit 2025 south crop (#f3f6f6), shaded west crops #94969b / #8d908a (0.6 of sunlit); drawn near-white cool grey (#dcdedb rendered cream on the camera-matched sheet) so the city look keeps it pale'},
    dark: {slot: 'stone', measured: '#474c50', why: 'palette name only: the charcoal cladding of the east end, sunlit #55646a in the south crop'},
    stone: {slot: 'paint', why: 'palette name only: the pale window reveals of the charcoal end'},
    canopyGlass: {slot: 'glass', why: 'the blue glass of the stair slot and its heads'},
  },
  'strawinskypad-100': {
    concrete: {slot: 'stone', measured: '#dcdcd6', why: 'palette name only: the pale concrete frame of slab edges and columns (sunlit near-white on the south and west 2025 crops, mid grey in the shaded north crops)'},
    canopyGlass: {slot: 'glass', why: 'the dark glass of the recessed top storey'},
    dark: {slot: 'frame', why: 'dark cornice, top-storey mullions and the entrance canopy'},
    blue: {slot: 'paint', why: 'the blue PHILIPS roof letters'},
  },
  'sint-jacob-plantage': {
    greyBrick: {slot: 'brick', measured: '#9c9488', why: 'buff-grey brick piers of the two-storey base: 2025 crops w02-30 #98a096/#90988e and w06-120 #8f9999/#949e9b (bluish cast), the alt crop of w06-120 #a79172 (warm); drawn between'},
    brick: {slot: 'brick', measured: '#ddd6c9', why: 'the near-white cream brick of the upper storeys on the Middenlaan and SE fronts: the 2025 crops w02-30 and w06-120 saturate (#fbfbf5-#ffffff), the alt crop of w06-120 reads #e7ddcf; drawn #ddd6c9 so the city look keeps it pale instead of mapping it into the brick range'},
    red: {slot: 'brick', why: 'palette name only: the dark brown-grey brick of the SW and NW fronts, base to coping (w08-210, w04-300)'},
    stone: {slot: 'stone', measured: '#efede6', why: 'palette name only: white precast concrete band and first-floor balcony slabs (saturated white in the 2025 crops)'},
    concrete: {slot: 'paint', why: 'palette name only: dark grey cantilevered balcony slabs (w06-120 #3b4145, w08-210)'},
    bronze: {slot: 'frame', why: 'black steel balcony and loggia rails, not bronze'},
    dark: {slot: 'frame', why: 'dark window and loggia frames and infill panels'},
    slate: {slot: 'slate', why: 'zinc mansard roof (standing seam), drawn in the slate slot'},
  },
  'rapenburgerstraat-4': {
    brick: {slot: 'brick', why: 'red-brown brick of the Rapenburgerstraat fronts (w05-149, w06-149, w04-149)'},
    red: {slot: 'brick', why: 'the salmon brick front on Valkenburgerstraat (w01-329); palette red'},
    greyBrick: {slot: 'brick', why: 'grey-brown brick of the middle Valkenburgerstraat front and its panels (w01-329)'},
    ochre: {slot: 'brick', why: 'palette name only: the red-brown brick strip and balcony front (w01-329)'},
    blue: {slot: 'brick', why: 'palette name only: the dark grey brick front with the ribbon storeys (w01-329)'},
    green: {slot: 'brick', why: 'palette name only: the dark red brick NE end (w09-147)'},
    pink: {slot: 'stucco', why: 'palette name only: the mauve-grey rendered panel (w06-149)'},
    concrete: {slot: 'stucco', why: 'palette name only: the pale blue-grey rendered panel (w04-149)'},
    stone: {slot: 'stucco', why: 'palette name only: the white render of the SW balcony corner (w07-153)'},
    gold: {slot: 'stucco', why: 'palette name only: the pink-grey rendered strip (w04-149)'},
    copper: {slot: 'paint', why: 'pale grey spandrel panels of the dark front (w01-329), not copper'},
    sandstone: {slot: 'paint', why: 'palette name only: grey concrete string courses, balconies, copings and canopy'},
    bronze: {slot: 'paint', why: 'grey metal balcony rails and balconettes, not bronze'},
    dark: {slot: 'frame', why: 'dark shopfront frames, fascias and doors (w01-329)'},
    slate: {slot: 'bitumen', why: 'flat bitumen roofs, not slate'},
  },
  'dejong-lairessestraat-oost': DEJONG_LAIRESSE_TAGS,
  'dejong-lairessestraat-west': DEJONG_LAIRESSE_TAGS,
  'lammers-amsteldijk-noord': LAMMERS_TAGS,
  'lammers-amsteldijk-zuid': LAMMERS_TAGS,
  'loogman-amstelkade': LOOGMAN_TAGS,
  'looy-hugo-de-grootkade': LOOY_TAGS,
  'looy-van-reigersbergenstraat': LOOY_TAGS,
  'looy-van-houweningenstraat': LOOY_TAGS,
  'loogman-maasstraat': LOOGMAN_TAGS,
  'loogman-slingerbeekstraat': LOOGMAN_TAGS,
  'loogman-churchill-laan': LOOGMAN_TAGS,
  'staalk-orteliusstraat-west-zuid': STAALK_TAGS,
  'staalk-orteliusstraat-west-noord': STAALK_TAGS,
  'staalk-orteliusstraat-oost-zuid': STAALK_TAGS,
  'staalk-orteliusstraat-oost-noord': STAALK_TAGS,
  'gratama-apollolaan': GRATAMA_APOLLO_TAGS,
  'gratama-mozartkade': GRATAMA_APOLLO_TAGS,
  'leliman-koekoeksplein': LELIMAN_KOEKOEK_TAGS,
  'staal-pythagoras-noord': STAAL_LINNAEUS_TAGS,
  'staal-pythagoras-zuid': STAAL_LINNAEUS_TAGS,
  'staal-copernicus': STAAL_LINNAEUS_TAGS,
  'walenkamp-meeuwenlaan': WALENKAMP_MEEUWEN_TAGS,
  'walenkamp-mezenstraat': WALENKAMP_MEEUWEN_TAGS,
  'walenkamp-ganzenweg': WALENKAMP_MEEUWEN_TAGS,
  'peters-amstelveenseweg': PETERS_TAGS,
  'baanders-roosevelt-oost': BAANDERS_ROOSEVELT_TAGS,
  'baanders-roosevelt-midden': BAANDERS_ROOSEVELT_TAGS,
  'baanders-roosevelt-west': BAANDERS_ROOSEVELT_TAGS,
  'baanders-roosevelt-maasstraat': BAANDERS_ROOSEVELT_TAGS,
  'peters-eosstraat': PETERS_TAGS,
  'peters-hesperiden': PETERS_TAGS,
  'noorlander-bellamystraat': NOORLANDER_TAGS,
  'noorlander-hasebroekstraat': NOORLANDER_TAGS,
  'vorkink-burenstraat': VORKINK_TAGS,
  'vorkink-bourbonstraat': VORKINK_TAGS,
  'vorkink-doormanstraat': VORKINK_TAGS,
  'vorkink-burenstraat-oost': VORKINK_TAGS,
  'versteeg-bourbon-noord': VERSTEEG_TAGS,
  'versteeg-bourbon-zuid': VERSTEEG_TAGS,
  'versteeg-coligny-noord': VERSTEEG_TAGS,
  'versteeg-coligny-zuid': VERSTEEG_TAGS,
  'kramer-kijkduinstraat': KRAMER_GIBRALTAR_TAGS,
  'kramer-livornostraat-west': KRAMER_GIBRALTAR_TAGS,
  'kramer-livornostraat-oost': KRAMER_GIBRALTAR_TAGS,
  'kramer-solebaystraat': KRAMER_GIBRALTAR_TAGS,
  'merkelbach-coligny': MERKELBACH_TAGS,
  'merkelbach-stolberg': MERKELBACH_TAGS,
  'roodenburgh-legmeerstraat-west': ROODENBURGH_TAGS,
  'roodenburgh-legmeerstraat-oost': ROODENBURGH_TAGS,
  'roodenburgh-vespuccistraat-zuid': ROODENBURGH_VESPUCCI_TAGS,
  'eldering-dacostaplein-noordwest': ELDERING_TAGS,
  'eldering-dacostaplein-noordoost': ELDERING_TAGS,
  'eldering-dacostaplein-zuidwest': ELDERING_TAGS,
  'eldering-dacostaplein-zuidoost': ELDERING_TAGS,
  'eldering-dacostastraat-6-8': ELDERING_TAGS,
  'roodenburgh-vespuccistraat-noord': ROODENBURGH_VESPUCCI_TAGS,
  'roodenburgh-surinameplein': ROODENBURGH_SURINAME_TAGS,
  'roodenburgh-surinamestraat': ROODENBURGH_SURINAME_TAGS,
  'vdmey-hoofdweg-zuid': VDMEY_TAGS,
  'vdmey-hoofdweg-noord': VDMEY_TAGS,
  'leliman-tugela-west': LELIMAN_TAGS,
  'leliman-tugela-oost': LELIMAN_TAGS,
  'epen-roelof-hartstraat': EPEN_HART_TAGS,
  'epen-hobbemakade': EPEN_HART_TAGS,
  'epen-gerard-terborgstraat': EPEN_HART_TAGS,
  'epen-krusemanstraat': EPEN_BERTELMAN_TAGS,
  'epen-bertelmanstraat': EPEN_BERTELMAN_TAGS,
  'epen-bertelmanplein': EPEN_BERTELMAN_TAGS,
  'epen-amstelveenseweg': EPEN_BERTELMAN_TAGS,
  'epen-bernard-kochstraat': EPEN_BERTELMAN_TAGS,
  'epen-willaertstraat': EPEN_BERTELMAN_TAGS,
  'epen-lastmankade': EPEN_1926_TAGS,
  'epen-des-presstraat': EPEN_1926_TAGS,
  'epen-bertelmanplein-west': EPEN_1926_TAGS,
  'kuipers-vaartstraat': KUIPERS_VEER_TAGS,
  'kuipers-vlietstraat': KUIPERS_VEER_TAGS,
  'kuipers-lutmastraat': KUIPERS_TALMA_TAGS,
  'kuipers-talmastraat': KUIPERS_TALMA_TAGS,
  'kuipers-zaanhof-spaarndammerdijk': KUIPERS_ZAANHOF_TAGS,
  'kuipers-zaanhof-zaanstraat-noord': KUIPERS_ZAANHOF_TAGS,
  'kuipers-zaanhof-zaanstraat-zuid': KUIPERS_ZAANHOF_TAGS,
  'zaandammerplein-blok-a-zuid': ZAANDAMMERPLEIN_A,
  'zaandammerplein-blok-a-west': ZAANDAMMERPLEIN_A,
  'zaandammerplein-blok-a-oost': ZAANDAMMERPLEIN_A,
  'zaandammerplein-blok-c-dijk': ZAANDAMMERPLEIN_C,
  'zaandammerplein-blok-c-houtrijk': ZAANDAMMERPLEIN_C,
  'van-hallstraat-west': VAN_HALLSTRAAT,
  'van-hallstraat-zuid': VAN_HALLSTRAAT,
  'van-hallstraat-oost': VAN_HALLSTRAAT,
  'van-hallstraat-noord': VAN_HALLSTRAAT,
  'lippits-israelskade': LIPPITS_TAGS,
  'lippits-ruysdaelkade': LIPPITS_TAGS,
  'lippits-hilligaert': LIPPITS_TAGS,
  'lippits-vangogh-noord': LIPPITS_TAGS,
  'lippits-vangogh-zuid': LIPPITS_TAGS,
  'walenkamp-tasmanstraat': WALENKAMP_TAGS,
  'hamers-israelskade': HAMERS_TAGS,
  'hamers-granaatstraat': HAMERS_TAGS,
  'nieuwen-amstel-waalstraat': NIEUWEN_AMSTEL_TAGS,
  'nieuwen-amstel-churchill-oost': NIEUWEN_AMSTEL_TAGS,
  'nieuwen-amstel-churchill-west': NIEUWEN_AMSTEL_TAGS,
  'nieuwen-amstel-maasstraat': NIEUWEN_AMSTEL_TAGS,
  'dunnebier-zwijgerlaan-noord': DUNNEBIER_TAGS,
  'dunnebier-zwijgerlaan-zuid': DUNNEBIER_TAGS,
  'dunnebier-geuzenkade': DUNNEBIER_TAGS,
  'dunnebier-geuzenstraat': DUNNEBIER_TAGS,
  'berlage-nachtegaalstraat': BERLAGE_SPREEUWEN_TAGS,
  'berlage-spreeuwenpark': BERLAGE_SPREEUWEN_TAGS,
  'epen-havikslaan': EPEN_VOGELBUURT_TAGS,
  'epen-zwaluwstraat': EPEN_VOGELBUURT_TAGS,
  'hamers-jan-lievensstraat': HAMERS_TAGS,
  'hamers-diamantstraat': HAMERS_TAGS,
  'walenkamp-bontekoestraat': WALENKAMP_TAGS,
  'walenkamp-nova-zemblastraat': WALENKAMP_TAGS,
  'stuyt-israelskade': STUYT_TAGS,
  'stuyt-israelskade-noord': STUYT_TAGS,
  'stuyt-hilligaert-zuid': STUYT_TAGS,
  'stuyt-hilligaert-noord': STUYT_TAGS,
  'gulden-helst-noord': GULDEN_PIJP,
  'gulden-mesdag-noord': GULDEN_PIJP,
  'gulden-helst-zuid': GULDEN_PIJP,
  'gulden-mesdag-zuid': GULDEN_PIJP,
  'gulden-aurikel-noord': GULDEN_AURIKEL,
  'gulden-aurikel-zuid': GULDEN_AURIKEL,
  'gulden-nigellestraat': GULDEN_AURIKEL,
  'gulden-nigelle-aurikel': GULDEN_NIGELLE,
  'gulden-nigelle-fresia': GULDEN_NIGELLE,
  'sportstraat-gratama-west': GRATAMA_HAGA,
  'sportstraat-gratama-noord': GRATAMA_HAGA,
  'sportstraat-gratama-oost': GRATAMA_HAGA,
  'theseusstraat-gratama-noord': GRATAMA_HAGA,
  'theseusstraat-gratama-zuid': GRATAMA_HAGA,
  'stadhouderskade-105-114': {
    brick: {slot: 'brick', why: 'red-brown brick of the eastern block on the Stadhouderskade, the school\'s two lower storeys and its lintels (w01-6, w02-155)'},
    sandstone: {slot: 'stucco', why: 'palette name only: white stucco ground storey, string courses, cornices, pilasters and window heads'},
    greyBrick: {slot: 'paint', why: 'palette name only: dark grey painted brick fronts of the row (w01-6)'},
    stone: {slot: 'stucco', why: 'palette name only: cream stucco fronts of the row (w01-6)'},
    concrete: {slot: 'stucco', why: 'palette name only: the pale grey front at the west end of the row (w01-6)'},
    blue: {slot: 'paint', why: 'palette name only: the dark shop base and fascia under the row (w01-6, w04-6)'},
    ochre: {slot: 'brick', why: 'palette name only: pale brick of the post-war Gerard Doustraat block (w03-186)'},
    red: {slot: 'brick', why: 'palette name only: brown brick of the low halls and the school lintels (w02-155, w03-186)'},
    dark: {slot: 'frame', why: 'shop frames and passage backs'},
    bronze: {slot: 'frame', why: 'palette name only: cast-iron balconies'},
    slate: {slot: 'slate', why: 'roofs and dormer cheeks'},
  },
  'sumatrakade-1101': {
    greyBrick: {slot: 'brick', why: 'dark grey brick of the quay fronts, towers and loggia frames (w01-16, w02-196)'},
    brick: {slot: 'brick', why: 'red brick of the east front (w01-16)'},
    pink: {slot: 'paint', why: 'pink ribbed spandrel band (w01-16, w02-196)'},
    green: {slot: 'paint', why: 'green ribbed spandrel band (w01-16, w02-196)'},
    sandstone: {slot: 'paint', why: 'palette name only: purple ribbed spandrel band (w01-16, w02-196)'},
    gold: {slot: 'paint', why: 'palette name only: yellow ribbed spandrel band (w01-16, w02-196)'},
    blue: {slot: 'paint', why: 'blue ribbed spandrel band (w01-16, w02-196)'},
    ochre: {slot: 'paint', why: 'palette name only: orange ribbed spandrel band (w01-16, w02-196)'},
    copper: {slot: 'paint', why: 'palette name only: teal ribbed spandrel band (w01-16, w02-196)'},
    red: {slot: 'paint', why: 'red ribbed spandrel band (w01-16); palette red'},
    stone: {slot: 'paint', why: 'palette name only: the white round columns of the voids (w01-16, w02-196)'},
    concrete: {slot: 'paint', why: 'palette name only: grey copings and the entrance canopy'},
    bronze: {slot: 'paint', why: 'pale metal loggia rails, not bronze'},
    dark: {slot: 'frame', why: 'dark void soffits, window frames of the scattered front and doors'},
    slate: {slot: 'bitumen', why: 'flat bitumen roofs, not slate'},
  },
  'rapenburgerstraat-220': {
    brick: {slot: 'brick', why: 'red-brown brick of the Rapenburgerstraat fronts (w04-147, w05-146)'},
    pink: {slot: 'stucco', why: 'palette name only: the mauve rendered proud panel on Rapenburgerstraat (w04-147)'},
    concrete: {slot: 'stucco', why: 'palette name only: the grey rendered proud panel on Rapenburgerstraat (w04-147)'},
    stone: {slot: 'stucco', why: 'palette name only: the white render of the two balcony corners (w04-147, w05-146)'},
    red: {slot: 'brick', why: 'the salmon brick front on Valkenburgerstraat (w01-329); palette red'},
    greyBrick: {slot: 'brick', why: 'grey-brown brick of the middle Valkenburgerstraat front and its panels (w01-329)'},
    ochre: {slot: 'brick', why: 'palette name only: the red-brown brick front with the balcony stack (w01-329)'},
    blue: {slot: 'brick', why: 'palette name only: the dark grey brick front with the ribbon storeys (w01-329)'},
    sandstone: {slot: 'paint', why: 'palette name only: grey concrete eaves slab, balconies and copings (w04-147)'},
    bronze: {slot: 'paint', why: 'grey metal balcony rails and French rails, not bronze'},
    dark: {slot: 'frame', why: 'dark shopfront frames, fascias and doors (w01-329)'},
  },
  'rinus-michelslaan-1': {
    greyBrick: {slot: 'brick', why: 'pale grey brick of the west slab and the north low block grid (w06-197, w01-6)'},
    ochre: {slot: 'brick', why: 'palette name only: mixed brown-grey brick of the north townhouses (w01-6)'},
    sandstone: {slot: 'paint', why: 'palette name only: the beige concrete frame of the middle south front (w02-194)'},
    red: {slot: 'brick', why: 'red-brown brick of the south-east curve and the corner tower (w05-196, w08-3); palette red'},
    brick: {slot: 'brick', why: 'dark mixed brick of the east wing (w03-105)'},
    dark: {slot: 'frame', why: 'black window frames, rails and gates of the pale brick fronts (w01-6, w04-276)'},
    bronze: {slot: 'frame', why: 'bronze-brown window frames of the beige frame front (w02-194), not bronze'},
    pink: {slot: 'paint', why: 'palette name only: the taupe infill panels behind the beige frame and the dark recess backs (w02-194, w03-105)'},
    concrete: {slot: 'paint', why: 'palette name only: beige balcony slabs and copings (w02-194)'},
    blue: {slot: 'paint', why: 'grey-green glass balcony rails (w02-194), not blue'},
    copper: {slot: 'door', why: 'timber front doors of the north townhouses (w01-6), not copper'},
    stone: {slot: 'stucco', why: 'palette name only: pale jamb panels and window surrounds of the townhouses (w01-6)'},
    slate: {slot: 'bitumen', why: 'flat bitumen roofs, not slate'},
  },
  'pieter-de-hoochstraat-13': {
    ochre: {slot: 'brick', why: 'palette name only: the orange-red brick of the garden side (w06-269, w10-269)'},
    red: {slot: 'paint', why: 'red painted frames of the glazed bay stacks on Pieter de Hoochstraat and the south side (w01-88, w03-179); palette red, not brick'},
    stone: {slot: 'paint', why: 'palette name only: the white painted frames of the garden-side bay stacks (w06-269)'},
    concrete: {slot: 'stucco', why: 'palette name only: grey concrete piers and plinth of the ground floor (w01-88)'},
    dark: {slot: 'frame', why: 'dark green shopfront and lobby frames (w01-88, w02-88)'},
    greyBrick: {slot: 'paint', why: 'palette name only: the shadowed dark recess under the roof storey and its soffit (w01-88, w02-88)'},
    green: {slot: 'paint', why: 'green painted steel of the roof storey fascia, glazing bars and the garden balcony band (w01-88, w10-269)'},
    slate: {slot: 'bitumen', why: 'flat bitumen roofs, not slate'},
  },
  'tweede-atjehstraat-2': {
    sandstone: {slot: 'brick', why: 'palette name only: the buff speckled brick of the Atjehstraat front and the glazed corner block (w01-181, w04-250)'},
    red: {slot: 'brick', why: 'the red brick strip on Tweede Atjehstraat and the red mews houses (w02-340, w03-1); palette red'},
    brick: {slot: 'brick', why: 'the brown-mix brick of the balconied middle front (w02-340)'},
    ochre: {slot: 'brick', why: 'palette name only: the salmon brick of the tall west block on Tweede Atjehstraat (w02-340)'},
    concrete: {slot: 'paint', why: 'pale concrete columns, sills, copings and balcony slabs (w04-250, w01-181)'},
    dark: {slot: 'frame', why: 'bronze-dark plinth glazing frames and dark front doors (w04-250, w02-340)'},
    bronze: {slot: 'paint', why: 'grey steel balcony rails and slabs (w02-340), not bronze'},
    greyBrick: {slot: 'door', why: 'palette name only: grey horizontal louvre panels of the front doors (w01-181, w02-340, w03-1)'},
    copper: {slot: 'door', why: 'palette name only: the timber-slatted garage gate (w02-340), not copper'},
    slate: {slot: 'bitumen', why: 'flat bitumen roofs and the zinc set-back storeys, not slate'},
    blue: {slot: 'paint', why: 'palette name only: grey zinc cladding of the set-back storey between the raised bays (w02-340)'},
  },
  'wiborgeiland-76': {
    ochre: {slot: 'brick', why: 'palette name only: the brown brick of the north-east block and the warehouse loggia backs (w01-320)'},
    red: {slot: 'brick', why: 'red brick of the four north-east spout gables, the white-bay front and the inferred walls (w01-320); palette red'},
    copper: {slot: 'brick', why: 'red-brown brick of the three spout gables south-west of the warehouses (w01-320), not copper'},
    greyBrick: {slot: 'brick', why: 'dark brick of the white-bay houses and the gabled pair (w01-320)'},
    sandstone: {slot: 'brick', why: 'palette name only: the buff brick of the shuttered neck-gable house (w01-320)'},
    gold: {slot: 'brick', why: 'palette name only: the buff brick of the pilaster block at the south-west end (w01-320, w05-231), not gold'},
    brick: {slot: 'brick', why: 'mixed brown brick of the two warehouse fronts (w01-320)'},
    stone: {slot: 'stucco', why: 'palette name only: white render and stone of the bay frames, plinths, copings, sills and name bands (w01-320)'},
    concrete: {slot: 'stucco', why: 'palette name only: pale set-back top storeys over the flat-topped fronts and the north-east balconies'},
    pink: {slot: 'paint', why: 'crimson painted shutters of the buff house (w01-320), not pink'},
    dark: {slot: 'frame', why: 'dark frames, doors, the dark ground storeys and the warehouse balcony rails (w01-320)'},
    slate: {slot: 'roofTile', why: 'slate-grey roof planes between the gables and the warehouse mansard'},
  },
  'albatrospad-1': {
    brick: {slot: 'brick', why: 'dark purple-grey brick of the whole block (w01-33, w04-123)'},
    frame: {slot: 'frame', why: 'red-brown window frames (w01-33)'},
    stone: {slot: 'frame', why: 'palette name only: white frames of the glazed tower stacks (w01-33, w04-123)'},
    green: {slot: 'paint', why: 'lime-green glass panels in the ground storey (w01-33, w04-123)'},
    ochre: {slot: 'frame', why: 'palette name only: timber frames of the ground-storey glazing (w04-123)'},
    copper: {slot: 'paint', why: 'orange-painted frame of the entrance portal (w01-33), not copper'},
    bronze: {slot: 'paint', why: 'dark metal window rails (w01-33), not bronze'},
    dark: {slot: 'paint', why: 'dark band over the ground storey'},
    concrete: {slot: 'paint', why: 'palette name only: dark grey coping'},
    red: {slot: 'door', why: 'red residential doors (w01-33)'},
    slate: {slot: 'bitumen', why: 'flat bitumen roofs, not slate'},
  },
  'revaleiland-121': {
    brick: {slot: 'brick', why: 'buff brick of the SE bay front and the inferred walls (w01-140)'},
    sandstone: {slot: 'brick', why: 'palette name only: the warmer buff brick of the banded west block (w01-140)'},
    red: {slot: 'brick', why: 'the paler sandy brick of the taller east block (w01-140); palette red'},
    greyBrick: {slot: 'brick', why: 'grey brick of the NE gallery block and its towers (w03-50)'},
    stone: {slot: 'stucco', why: 'palette name only: pale stone columns and beam of the shop colonnade (w01-140)'},
    concrete: {slot: 'paint', why: 'palette name only: pale concrete fins, balcony slabs and copings (w03-50, w01-140)'},
    ochre: {slot: 'brick', why: 'palette name only: the dark slatted brick panels beside the banded block windows (w01-140)'},
    bronze: {slot: 'brick', why: 'dark shadowed brick of the recess backs between the bays (w01-140), not bronze'},
    dark: {slot: 'frame', why: 'dark shopfront frames, doors, gateway and gallery depths (w01-140, w03-50)'},
    slate: {slot: 'bitumen', why: 'flat bitumen roofs, not slate'},
  },
  'valkenburgerstraat-69': {
    greyBrick: {slot: 'brick', why: 'dark grey brick of the Valkenburgerstraat ribbon front (w02-329)'},
    sandstone: {slot: 'brick', why: 'palette name only: the mauve-grey brick of the two middle Valkenburgerstraat fronts and the set-back storeys (w02-329)'},
    red: {slot: 'brick', why: 'the red brick strip on Valkenburgerstraat and the maroon panels on Rapenburgerstraat (w02-329, w07-149, w06-149); palette red'},
    ochre: {slot: 'brick', why: 'palette name only: the dark brown brick maisonette base on Koerierstersplein and the loggia backs (w03-57)'},
    stone: {slot: 'stucco', why: 'palette name only: the white render of the Koerierstersplein block and the Rapenburgerstraat panels (w03-57, w05-149, w08-153)'},
    concrete: {slot: 'paint', why: 'palette name only: grey concrete balconies, copings, string courses and fascias (w04-328)'},
    copper: {slot: 'stucco', why: 'pale grey glass-block panels under the dark front\'s lower windows (w02-329), not copper'},
    bronze: {slot: 'paint', why: 'grey metal balcony rails and mesh (w04-328, w08-153), not bronze'},
    blue: {slot: 'frame', why: 'dark blue-grey window frames and a navy maisonette door on Koerierstersplein (w03-57)'},
    dark: {slot: 'frame', why: 'dark shopfront frames, sign fascias and dark doors (w02-329, w04-328)'},
    slate: {slot: 'bitumen', why: 'flat bitumen roofs, not slate'},
  },
  'kramatplantsoen-203': {
    sandstone: {slot: 'brick', why: 'palette name only: the buff brick of the care home and the slab\'s lower three storeys (w02-283, w03-90)'},
    red: {slot: 'brick', why: 'dark red-brown brick plinth under the buff brick (w01-193, w12-192); palette red'},
    stone: {slot: 'stucco', why: 'palette name only: the white rendered stair towers at the slab ends and the care home\'s north end (w15-0, w14-0, w12-192)'},
    concrete: {slot: 'paint', why: 'palette name only: grey concrete ledges, copings and the balcony slabs (w03-90, w11-90)'},
    greyBrick: {slot: 'stucco', why: 'pale grey panels of the slot loggias\' back walls (w04-270, w11-90), not brick'},
    blue: {slot: 'paint', why: 'grey slab-edge bands on the loggia back walls (w11-90), not blue'},
    bronze: {slot: 'paint', why: 'grey metal: balcony mesh panels, the ribbed plant room, the garden-side cladding, awning arms and roof railing (w09-90, w11-90), not bronze'},
    pink: {slot: 'accent', why: 'cream fabric of the drop-arm awnings on the Kramatplantsoen south front (w01-193), not pink'},
    dark: {slot: 'frame', why: 'dark grey window spandrels, the lobby strip frames, the link fascia and the terrace canopy (w01-193, w09-90, w06-192)'},
    slate: {slot: 'bitumen', why: 'flat bitumen roofs of the care home, the slab and the link, not slate'},
  },
  'kramatplantsoen': {
    sandstone: {slot: 'stucco', why: 'palette name only: the sand-ochre render of the three housing slabs (w02-270, v01 2024 recording_2024-09-16_07-18-19_03199)'},
    stone: {slot: 'stucco', why: 'palette name only: the greyer render of the blank slab end walls and the window sills (w03-0, w10-180)'},
    concrete: {slot: 'paint', why: 'palette name only: the white-painted north flue shaft and the thin white canopy bands of the plinth (w03-0, w07-270)'},
    bronze: {slot: 'paint', why: 'grey horizontally ribbed metal cladding of the north wing and the roof plant enclosures (w03-0, w09-90), not bronze'},
    greyBrick: {slot: 'brick', why: 'anthracite brick of the north-east plinth box (w13-90, w18-359)'},
    slate: {slot: 'bitumen', why: 'flat bitumen roofs of the slabs and the plinth, not slate'},
    blue: {slot: 'glass', why: 'pale frit-glass clerestory panels over the plinth canopy (w01-90, w07-270)'},
    dark: {slot: 'frame', why: 'dark grey panels of the glazed lobby strips beside the shafts and the FLEVOPOORT letters (w01-90 2017, w14-179, w03-0)'},
  },
  'spaarbank-singel-548': {
    blue: {slot: 'glass', why: 'palette name only: the lighter glazed spandrels (register: borstweringen verglaasd; w01-194, w02-1)'},
    slate: {slot: 'bitumen', why: 'flat roofs and roof terraces (3DBAG flat pieces at 16.4, 20.4 m), not slate'},
    bronze: {slot: 'paint', why: 'palette name only: painted steel rooftop posts, beams and knee braces, and the steel vent louvre over the staff entrance (w01-194 2019, w02-1 2017)'},
    dark: {slot: 'door', why: 'the dark doors and the staff entrance (w01-194 2019)'},
  },
  'rioolgemaal-zeeburgerdijk': {
    red: {slot: 'brick', why: 'palette name only: the darker brick corbel course under the hall eaves (w01-359), brick, not paint'},
    greyBrick: {slot: 'brick', why: 'the dark glazed-brick plinth (w01-359, 2024)'},
    slate: {slot: 'roofTile', why: 'the dark ceramic pantiles of the hall and house roofs (w01-359), not slate'},
    dark: {slot: 'bitumen', why: 'the flat roof of the link and the black house door (w01-359)'},
    green: {slot: 'paint', why: 'the dark green Pompstation sign board over the link (w01-359 2022, 2024)'},
    concrete: {slot: 'paint', why: 'palette name only: the white-painted timber eaves cornices and the dormer of the house (w01-359, w03-270), not concrete'},
  },
  'aurora-overtoom': {
    stone: {slot: 'stone', measured: '#d8d3c8', why: 'the pale grey-white natural-stone cladding over the full height of the front (w01-40 2021 crop: shaded stone near white under warm light, the 2025 overcast crop a neutral grey with a blue cast, the 2021 overcast Overtoom crop warm grey #84786c; register). Measured so the city look does not mix it 45 % into its beige sandstone (r11 drew #c2baab as taupe)'},
    concrete: {slot: 'stucco', why: 'the white rendered round pilotis and the soffit under the lifted volume (w01-40, w02-334)'},
    bronze: {slot: 'frame', why: 'palette name only: the dark metal mullions of the recessed ground-storey glazing (w01-40)'},
    dark: {slot: 'frame', why: 'the dark metal fascia and frames of the shop boxes and the doors (w01-40, w02-334)'},
    slate: {slot: 'bitumen', why: 'palette name only: the flat roofs (3DBAG), not slate'},
    blue: {slot: 'paint', why: 'palette name only: the dark interior seen through the recessed ground-storey glazing (w01-40)'},
  },
  'wonderkamer-kanaalstraat': {
    brick: {slot: 'brick', measured: '#5d3f31', why: 'dark red-brown brick of the 1906 school front (w01-338 2024 overcast, piers #523829)'},
    red: {slot: 'accent', measured: '#9a5233', why: 'palette name only: the orange brick bands and relieving arches (w01-338), brick, not paint'},
    stone: {slot: 'stone', why: 'natural-stone sills, cornice, statue and niche (w01-338)'},
    bronze: {slot: 'door', why: 'palette name only: the brown timber double doors of the end bays (w01-338 #2a1305 in shade)'},
    greyBrick: {slot: 'brick', why: 'the dark plinth course (w01-338)'},
    dark: {slot: 'bitumen', why: 'the flat roofs (3DBAG) and the vent grilles'},
  },
  'generator-mauritskade': {
    brick: {slot: 'brick', measured: '#4e4038', why: 'dark purple-brown brick of the 1916 laboratory (w03-342, w04-26, w06-297: shaded samples #363b3f with a blue cast, warmer in the 2022 crops)'},
    stone: {slot: 'stone', why: 'the light natural-stone coping, string course and the tower frames and gable face (w03-342, w04-26)'},
    bronze: {slot: 'frame', why: 'palette name only: the dark mullions and transoms of the glass rooftop storey (w03-342)'},
    dark: {slot: 'bitumen', why: 'the flat roofs (3DBAG), the tower door and the entrance canopy'},
    concrete: {slot: 'paint', why: 'palette name only: grey plant housing over the glass storey (3DBAG)'},
    gold: {slot: 'paint', why: 'palette name only: the pale blue-white Generator logo and GENERATOR letters (w04-26, w13-27)'},
  },
  commandementsgebouw: {
    concrete: {slot: 'stone', measured: '#978e7f', why: 'the warm grey exposed-aggregate concrete panels (w02-145 2017 overcast #90846e, lifted for the hazy capture), not the city sandstone'},
    brick: {slot: 'brick', measured: '#5f5247', why: 'the dark grey-brown brick of the end walls and corner piers (w03-56 2017 #675b4d)'},
    greyBrick: {slot: 'paint', why: 'palette name only: the dark grey painted window posts, louvres, stair-tower mullions and the walkway beam (w01-325, w02-145)'},
    pink: {slot: 'frame', why: 'palette name only: the light aluminium roof coping (w03-56)'},
    dark: {slot: 'bitumen', why: 'the flat roof (3DBAG), the panel joints, downpipes and door frames'},
  },
  'pakhuis-afrika': {
    stone: {slot: 'stone', why: 'the light grey precast concrete skin of the tower and the cantilevered block (w02-106, w05-196)'},
    pink: {slot: 'paint', why: 'palette name only: the salmon-red patches mottling the grey concrete skin (w02-106, w05-196)'},
    blue: {slot: 'paint', why: 'palette name only: the dark back wall of the gap under the cantilever (w04-196)'},
    slate: {slot: 'bitumen', why: 'flat roofs (3DBAG flat pieces at 18.2 and 34.5 m), not slate'},
    bronze: {slot: 'paint', why: 'palette name only: painted steel drop balconies, railing, window frames and the AFRIKA letters (w01-16, w06-196)'},
    greyBrick: {slot: 'paint', why: 'palette name only: the grey slatted box balconies on the IJ front (w01-16)'},
    red: {slot: 'frame', why: 'the red-brown window frames of the warehouse (w01-16, w04-196)'},
  },
  'oostenburgergracht-15': {
    red: {slot: 'brick', why: 'palette name only: the darker brick rowlocks of the relieving arches (w02-210), brick, not paint'},
    ochre: {slot: 'stone', why: 'sandstone springers and the lintel band by the statue (register: zandstenen aanzetstukken; w02-210)'},
    concrete: {slot: 'stone', why: 'natural stone sills (register: lekdorpels van natuursteen) and the grey quay plinth (w04-31), not concrete'},
    white: {slot: 'paint', why: 'the light tableaux (Distel tiles) and the painted copings of the chapel bay and stair block (w04-31, r812)'},
    copper: {slot: 'accent', why: 'the green-grey patinated metal coping of the parapet and gable (w02-210 2021, sampled #7f9191)'},
    bronze: {slot: 'paint', why: 'the line of capitals on the tableaux'},
    dark: {slot: 'bitumen', why: 'flat bitumen roofs (register: plat dak); also the doors, grilles and the basement hood'},
  },
  'maison-de-vries-leidseplein': {
    stone: {slot: 'stucco', why: 'white-painted fronts (register 209014: de gevels zijn wit geverfd), not bare stone'},
    white: {slot: 'paint', why: 'painted timber oriels and window frames'},
    blue: {slot: 'paint', why: 'navy stripes of the awning canvas (w02-229 2019-2021)'},
    copper: {slot: 'accent', why: 'zinc-clad corner pinnacles (register: zinkgedekte hoekpinakels), metal, not copper'},
    greyBrick: {slot: 'paint', why: 'grey painted cash-machine panels of the shop front'},
    dark: {slot: 'paint', why: 'dark painted plinths, shop-front frames and the pierced openings of the bay plinths'},
  },
  'nieuwe-achtergracht-129': {
    slate: {slot: 'roofTile', why: 'grey tiled hipped roofs (register: schilddaken; w02-163 2019, w03-30), not slate'},
    dark: {slot: 'bitumen', why: 'flat roofs of the towers, the small-window block and the stair; also the doors'},
    concrete: {slot: 'paint', why: 'light painted overhanging eaves board, canopies and dormer cheeks (w02-163, w03-30), not concrete'},
    greyBrick: {slot: 'stone', why: 'grey sills and the water table over the souterrain (w02-163)'},
  },
  'casa-rosso': {
    greyBrick: {slot: 'paint', why: 'palette name only: the black-painted screen front, the marquee box, the canopy and the entrance posts (b_20250114_1026_Track06_Sphere_00114), not brick'},
    stone: {slot: 'paint', why: 'grey metal coping of the screen'},
    concrete: {slot: 'paint', why: 'pale grey painted panels behind the elephant and the light grey roller shutter, not concrete'},
    green: {slot: 'paint', why: 'the green planting bed of the two vertical planted walls (2025 captures)'},
    copper: {slot: 'paint', why: 'palette name only: darker green clumps of the planted walls, not copper'},
    bronze: {slot: 'paint', why: 'palette name only: the black body of the cut-out elephant sign, not bronze'},
    pink: {slot: 'accent', why: 'pink neon outline of the elephant, the painted shutter elephant and the pig figures'},
    red: {slot: 'accent', why: 'the red neon line under the fascia, the medallion rim and the rose'},
    gold: {slot: 'accent', why: 'gilt fascia letters and the gilt triangles on the entrance posts'},
    sandstone: {slot: 'paint', why: 'palette name only: the pale face of the pediment medallion'},
  },
  'moulin-rouge-amsterdam': {
    bronze: {slot: 'paint', why: 'palette name only: the black display-case boxes, the souterrain hood, the hanging board and its bracket, the railings'},
    pink: {slot: 'accent', why: 'palette name only: red neon frames and lettering of the display cases, the hood edge and the hanging-sign lettering'},
    red: {slot: 'accent', why: 'the dark red MOULIN ROUGE letters over the ground floor'},
    concrete: {slot: 'stone', why: 'grey stone stoop landing and steps (recording_2025-06-30_05-16-46_01543)'},
    stone: {slot: 'paint', why: 'cream painted cornice and the hoist-housing cap'},
  },
  'utrechtsestraat-9-17': {
    sandstone: {slot: 'stone', why: 'palette name only: grey granite base, portals, copings and the Amsterdam arms (w04-258, w06-274)'},
    slate: {slot: 'bitumen', why: 'flat roofs of the office block and its setbacks, not slate'},
    bronze: {slot: 'glass', why: 'attic pavilion glazing behind the Utrechtsestraat cornice (w01-257), drawn on the shell walls'},
    greyBrick: {slot: 'frame', why: 'light metal roof railing on the Rembrandtplein front (2025 panorama), not brick'},
    blue: {slot: 'paint', why: 'teal clock dials of the tower (tower-top.jpg)'},
  },
  pontsteiger: {
    stone: {slot: 'stucco', why: 'palette name only: the white round columns of the open ground floor, drawn as the palette white (catalogue override); stucco as the inferred `white` slot'},
  },
  'pentagon': {
    concrete: {slot: 'stone', why: 'exposed light grey-beige concrete frame: columns, slab edges, copings and balcony slabs (w01-71, w08-318)'},
    slate: {slot: 'bitumen', why: 'low-pitch dark grey roofs of the housing block (PDOK orthophoto), not slate'},
    blue: {slot: 'paint', why: 'pale blue-grey spandrel panels under the windows (w04-220, w08-318)'},
    green: {slot: 'paint', why: 'pale green spandrel panels on the Moddermolenstraat side (w07-306)'},
    stone: {slot: 'paint', why: 'palette name only: the white-painted raking struts of the Sint Antoniesbreestraat arcade (w01-71)'},
    // `paint`, as condomerie and moulin-rouge tag their painted railings: a `frame` railing is solid host to the openings gate, which then
    // read the corner-balcony window frames behind it as buried (poke 4 on a rebuild; the installed GLB predates this tag and drew paint).
    bronze: {slot: 'paint', why: 'dark grey painted metal balcony railings (w01-71, w08-318)'},
    greyBrick: {slot: 'brick', why: 'pale grey brick plinth under the ground-floor glazing (w04-220)'},
    red: {slot: 'frame', why: 'red-painted shop frames in the arcade (w01-71)'},
  },
  'port-van-cleve': {
    brick: {slot: 'brick', measured: '#5e342b', why: 'deep red-brown brick of the hotel front in shade (nzv-0, TMX7316010203-001900_pano_0006_000054; blind review 2026-11-15 read #5a3830-#6b4236; #7e4a3e and #6e3e34 still drew orange-red in the lit game frame)'},
    sandstone: {slot: 'stone', measured: '#776b5e', why: 'weathered buff-grey sandstone bands, pediments, surrounds and pinnacles: nzv-0 reads #5a5654-#64615e overcast, a blind review #8f8170 (2026-11-15: #958a78 and #7a705f drew cream lit, the neutral #6b6560 read cool mauve-grey)'},
    glass: {slot: 'glass', measured: '#2a2a2e', why: 'dark glazing of the hotel front (nzv-0; blind review 2026-11-15: the unmeasured glass cell drew pale periwinkle)'},
    frame: {slot: 'frame', measured: '#4a3028', why: 'dark brown timber window frames of the hotel front (nzv-0)'},
    ochre: {slot: 'brick', measured: '#4e3a34', why: 'palette name only: the dark purple-brown brick of the later Spuistraat hotel block (w02-290; blind re-read 2026-11-15 read #4a3a34)'},
    stone: {slot: 'stone', measured: '#8c8a84', why: 'grey stone ground-floor arcade and plinth (nzv-0)'},
    pink: {slot: 'accent', why: 'red neon letters of the roof sign die PORT van CLEVE (TMX7316010203-001900_pano_0006_000054)'},
    concrete: {slot: 'stone', why: 'white stone frieze panels, sign lettering and the stepped-gable house\'s white ground floor and step caps (w02-290)'},
    greyBrick: {slot: 'slate', why: 'lead dome over the annex erker (w04-117)'},
    bronze: {slot: 'frame', why: 'dark letters of the frieze and the steel frame of the roof sign'},
    blue: {slot: 'paint', why: 'dark blue entrance canopy and the De Blauwe Parade sign panel'},
  },
  'room-mate-aitana': {
    glass: {slot: 'paint', why: 'curtain wall: pale reflective glazing that mirrors the sky (w01-183 #687d9c, the 2018 IJdok frame pale green-white); the glass slot drew it opaque dark slate, unrecognisable in the blind review, so it is a pale panel'},
    dark: {slot: 'glass', why: 'darker opening lights in the window strips'},
    frame: {slot: 'frame', why: 'dark grey aluminium transoms and mullions (w01-183 #3c4447-#545b61)'},
    stone: {slot: 'paint', why: 'grey metal plinth panels (w01-183 #74726e at gain 1.04)'},
  },
  'oba-staatsliedenbuurt': {
    brick: {slot: 'brick', measured: '#5e504b', why: 'dark purple-brown brick of the block: w02-121 (2017) #4c413d at gain 1.26 on its white frames; w01-210 (2024) #68625d at gain 0.85, green cast removed'},
    stone: {slot: 'brick', measured: '#b3ada0', why: 'cream brick bands and the bay towers: w01-210 #d7e9dd at gain 0.85 (cast removed), w02-121 #87867c at 1.26; the 2025 Van Hallstraat frame read it yellower than the photo at #c8c2b2, so the overcast w02 value leads'},
    greyBrick: {slot: 'brick', why: 'dark blue-grey glazed brick of the corner tower and the passage piers (w04-211, w06-211)'},
    ochre: {slot: 'paint', why: 'pale rendered walls of the set-back top storeys (w01-210, w02-121), not ochre brick'},
    blue: {slot: 'brick', why: 'the corner tower walls of the 3DBAG shell: dark blue-grey glazed brick (w04-211, w06-211)'},
    pink: {slot: 'paint', why: 'the shaded back wall of the balcony bays and the passage'},
    frame: {slot: 'frame', why: 'grey steel truss over the passage (w04-211)'},
  },
  wilhelminatoren: {
    brick: {slot: 'brick', measured: '#9e8576', why: 'salmon-brown brick of the tower: w01-67T (2022) #998072-#a48f83 at gain 1.13 on its white frames, w03-338T (2021) #9f8579 at gain 0.95'},
    greyBrick: {slot: 'brick', measured: '#6a5454', why: 'palette name only: the dark purple-brick panels between windows, w01-67T #604c4c at gain 1.13'},
    canopyGlass: {slot: 'paint', why: 'pale see-through glazing of the escape stair (w01-67T #90989e; the 2021 WG-plein frame): the glass slot draws it near-black, so it is tagged as a pale panel'},
    bronze: {slot: 'frame', why: 'blue-grey steel of the escape stair and the loggia rails'},
  },
  'schiller-rembrandtplein': {
    brick: {slot: 'brick', measured: '#846b66', why: 'muted mauve-brown brick of the hotel front: w01-348 (TMX7316010203-001900_pano_0005_000734, 2020-08-31) brick piers of the upper floors #816a67-#85726e (trimmed median), white frames #d4d4d7 as the 215 light-trim reference (measureFacade convention, gain 1.01). Was #5a3530, a blind read that drew saturated red (gain experiment 2026-11-16: photo #79635d, drawn #4e2c29)'},
    sandstone: {slot: 'stone', measured: '#b3a58e', why: 'pale beige-grey stone of the oriels, the corner tower and the window dressings (w01-348)'},
  },
  kalvertoren: {
    white: {slot: 'accent', why: 'white stone bands, keystones, portals and gable dressings on the red-brick Singel range (w01-192L)'},
    red: {slot: 'roofTile', why: 'red pantile saddle roofs behind the two Singel gables (tower-singel-even-e), not brick'},
    pink: {slot: 'paint', why: 'painted red shield of the Amsterdam arms over the west portal (w01-192)'},
    sandstone: {slot: 'stone', why: 'grey stone plinth of the Singel range'},
    concrete: {slot: 'stone', why: 'the roof colonnade columns and beam read as cast stone in w01-192L'},
    bronze: {slot: 'slate', why: 'dark metal caps of the stone-block attic and the tower (w03-190, crown-singel-265) and the curtain spandrels'},
    canopyGlass: {slot: 'glass', why: 'glass balustrades, the lattice canopies and the cafe storey'},
    dark: {slot: 'frame', why: 'dark window frames, rails, mullions and door leaves'},
  },
  'magere-brug': {
    green: {slot: 'paint', why: 'white-painted timber leaves, portals and balance beams (Magere brug amsterdam.jpg, Magerebrug.jpg); palette name only, the override colour is the measured white'},
    copper: {slot: 'paint', why: 'dark-painted iron rods, struts, railings and lantern posts'},
    bronze: {slot: 'paint', why: 'tarred timber bascule piers, fender piles and the counterweight box'},
  },
  'ziggo-dome': {
    slate: {slot: 'bitumen', measured: '#e8e7e3', why: 'flat roof of white membrane: PDOK luchtfoto Actueel_orthoHR over the roof, four 100 x 70 px samples #e6e6e2-#eae9e5 (median #e8e7e3); the roof-facts sidecar reads the same pand white-membrane #e6e6de at confidence 0.8. Not slate, and not the gravel the look gave it'},
  },
  'da-costakade-146': {
    ochre: {slot: 'brick', why: 'ochre brick of the 1902 Tetterode factory front (monument register 524828 "okerkleurige bakstenen"; w01-248, Commons Bilderdijkstraat 163.jpg)'},
    pink: {slot: 'brick', why: 'brown brick of the 1898 dairy front (register 524830 "bruine steen"; w01-248, Commons Bilderdijkstraat 159.jpg)'},
    sandstone: {slot: 'brick', why: 'cream brick of the Da Costakade 136-140 housing block (w05-67, w07-68, w11-67); also the cream-painted dormers and cornice consoles of the 1909 range (w02-67)'},
    gold: {slot: 'door', why: 'brown varnished wooden doors of the factory side parts (w01-248: the double door at n 39 and the door at n 62.6)'},
    copper: {slot: 'roofTile', why: 'red-brown pantiles on the dairy gable and its short roof (register 524830 "zadeldak met pannen", "dakschild met pannen")'},
  },
  'tugelahuis-tugelaweg': {
    red: {slot: 'roofTile', measured: '#9c5a40', why: 'the dark rust-red tiled roof and rake boards (PDOK 2025 orthophoto; w01-63 rakes): the city pantile range lifted it to bright orange (r12 sheet)'},
  },
  'henrick-de-keijser-buurtgebouw': {
    red: {slot: 'roofTile', measured: '#8f5445', why: 'the red-brown pantiles (w01-258 2020, w05-168 2019 sunlit plane, PDOK 2025 orthophoto): the city pantile range drew them bright orange (board, r12 follow-up)'},
    dark: {slot: 'brick', measured: '#4e3a33', why: 'the dark brown brick chimney stack on the ridge by the south gable (w01-258, w05-168)'},
  },
  'depot-scheepvaartmuseum': {
    concrete: {slot: 'stucco', measured: '#dcd3c0', why: 'pale champagne metal cladding panels (w04-225, w12-130 lit), smooth: the stucco cell, not the paint cell whose tile pattern read as paving at street range'},
    slate: {slot: 'bitumen', measured: '#cfd2d2', why: 'pale metal roof planes, white in sun and blue-grey in shade (PDOK 2025 orthophoto), not slate; the flat cell (the paint cell drew a paving-like tile pattern)'},
    brick: {slot: 'brick', measured: '#5e5246', why: 'the dark brown-grey brick of the old yard wall (w03-138, w04-225, w12-130)'},
    gold: {slot: 'door', why: 'weathered brown timber gates and canopy (w04-225, w10-139), not metal'},
  },
  'hans-en-grietje-spiegelgracht': {
    slate: {slot: 'roofTile', measured: '#b47c5e', why: 'red-orange pantiles of the hipped roof (w01-191 2023 sunlit crop, median #cc9472 washed out; drawn a step deeper): not slate, and the city pantile range drew r12 tiled roofs bright orange'},
    red: {slot: 'paint', why: 'palette name only: the red stripes of the canvas markiezen, the flowers and the chef\'s apron, not brick'},
    pink: {slot: 'paint', why: 'palette name only: the painted face of the cut-out chef'},
  },
  'hotel-notting-hill': {
    brick: {slot: 'brick', why: 'measured: the purple-brown brick of both upper fronts, sunlit 2022 crop of w03-165 (#806a58)'},
    greyBrick: {slot: 'brick', why: 'measured: the grey-mauve brick of the south ground storey, w03-165 2022 (#978c7c)'},
    red: {slot: 'brick', why: 'measured: the darker rowlock brick arches over the windows, w03-165 2022 (#6b5244)'},
    stone: {slot: 'stone', why: 'measured: quoins, pilasters, cornice, sills, consoles and keystones in light stone, w03-165 2022 (#bbad93)'},
    sandstone: {slot: 'stone', why: 'palette name only: the grey stone cladding of the Westeinde ground storey and entrance bay (w01-75 2025, cast-corrected against the quoins)'},
    green: {slot: 'glass', why: 'palette name only: the frosted green glass panels under the lounge windows (w01-75 2025)'},
    bronze: {slot: 'paint', why: 'palette name only: black painted balconette ironwork, sconces and lanterns'},
    concrete: {slot: 'bitumen', why: 'palette name only: the flat roof behind the mansard'},
    ochre: {slot: 'stucco', why: 'palette name only; measured: the white painted mansard dormers (cheeks, fronts and hoods), w03-165 2022 (#eeeedb)'},
  },
  'nieuwe-doelenstraat-12': {
    greyBrick: {slot: 'slate', why: 'palette name only: the slate-hung cheeks of the two small mansard dormers on the Nieuwe Doelenstraat (w01-329, 2018 crop), not brick'},
    bronze: {slot: 'paint', why: 'palette name only: the black painted cast-iron balcony and its brackets (w04-149, 2021)'},
    sandstone: {slot: 'stone', why: 'carved sandstone rosettes, tympana, corbels and dormer pilasters (w02-147, 2017), not buff brick'},
  },
  'school-raamplein-1': {
    brick: {slot: 'brick', measured: '#744c4a', why: 'the brown-red brick of the Raamplein and Passeerdersgracht wings (w03-247 2023 overcast pier median #876157, hue 9, w04-246 2019); authored darker and bluer than the photo because the game light lifts and warms it: #8f5d50 drew orange #b57f66 (hue 19), #8a5c58 still drew salmon #ad8070 (hue 14, r15 engine=own frame); #744c4a, equal green and blue, aims at #916a5e in game'},
    ochre: {slot: 'brick', measured: '#826e60', why: 'palette name only: the brown-yellow brick of the risalits, the window panels, archivolts and frieze (w10-246 #8b7261, w09-246 #7b7467, register "bruingele metselstenen"), not render; #a88e70 drew sandy yellow #c5a176 in game and #9c8a76 still drew sand #b8aa97 (r15), so authored darker and a little bluer'},
    stone: {slot: 'stone', measured: '#a3a29c', why: 'Obernkirchen sandstone pilasters, bands, frames and cornice (w10-246 #918984, w03-247 cornice #88847c overcast); #b0aa9f drew cream #c7b9a5 in game against the grey photo'},
    greyBrick: {slot: 'stone', measured: '#8e8d88', why: 'palette name only: the rusticated Escaussines hardstone ground storey, porch and balcony (w03-247 #7f7d77, w09-246 #63635d in shade), not brick'},
    concrete: {slot: 'stone', measured: '#7f817e', why: 'palette name only: the darker hardstone plinth over the souterrain (w03-247 #767775) and the rustication joints, not concrete'},
    gold: {slot: 'paint', why: 'gilded frieze letters (WORLDWIDE / INSPIRING / AUDIENCES) and the eagle in the aedicule pediment (register)'},
  },
  'de-coenen-coenenstraat': {
    sandstone: {slot: 'stucco', why: 'palette name only: the pale cream render of the Coenenstraat front (w01-146, 2021 and 2022 crops); the sides are buff brick'},
  },
  'jungle-swindenstraat': {
    brick: {slot: 'brick', measured: '#bfbcb4', why: 'the pale buff-grey brick of the classroom wings and the hall base (w07-341 2019 overcast #afa499, w12-100, w18-160 #b3ac99, lifted for sun on w06-161): the city brick range would warm and darken it; cooled at integration 2026-11-22 (was #c4bba8, read cream in game beside the grey photo)'},
    sandstone: {slot: 'brick', measured: '#b5b0a6', why: 'palette name only: the buff brick of the street-front corner block (w01-340, 2019); cooled at integration (was #b8ad98, read cream)'},
    concrete: {slot: 'stone', measured: '#c5c5c0', why: 'pale panel cladding of the street-front upper storey (w01-340 #bdb7aa, w03-338; the 2019 pano sky-lit panel reads neutral #d2d5d5), not render; cooled at integration (was #c6c1b3)'},
    greyBrick: {slot: 'stone', measured: '#b2b8bd', why: 'palette name only: the silver-grey panel cladding of the hall box (w02-70, 2022), not brick'},
    stone: {slot: 'stone', measured: '#c8c8c2', why: 'light-grey concrete floor bands, coping, edge strips, beams and fins (w07-341 #b9b8b5, w19-340)'},
    slate: {slot: 'bitumen', measured: '#949996', why: 'grey flat roofs: PDOK Actueel_orthoHR samples #909694-#969a97 over the wings, #878d8f on the front block; not slate'},
    pink: {slot: 'stucco', why: 'palette name only: the white render of the street front and the hall base (w01-340, w02-70)'},
    red: {slot: 'paint', why: 'the painted red window frames and porthole panels of the west wing (w07-341, w08-281)'},
    blue: {slot: 'paint', why: 'the painted blue window frames of the south and east wings (w06-161, w12-100, w18-160)'},
    copper: {slot: 'paint', why: 'blue canvas awnings (w11-160, w17-280, w24-159), not copper'},
    gold: {slot: 'paint', why: 'painted yellow posts, strip and planters on the street front (w01-340)'},
    green: {slot: 'paint', why: 'painted green planter shelves, strip, canopy and the JUNGLE panel (w01-340, w03-338)'},
    ochre: {slot: 'paint', why: 'the orange band of the knitted post cover and the round sign on the school gate'},
    bronze: {slot: 'frame', why: 'dark brown window frames of the street-front shop and entrance (w01-340)'},
  },
  'olympus-hygieaplein': {
    sandstone: {slot: 'brick', why: 'palette name only: the darker buff brick of the two banded stair towers (w05-124 2018/2025, Commons Europaschool pic1-3), not stone'},
    red: {slot: 'brick', why: 'the dark purple-brown brick plinth and planter walls (w05-124 2025, w02-124, w03-122), not render'},
    slate: {slot: 'bitumen', why: 'the flat roofs behind the parapets (3DBAG LoD2.2 roof 13.9-14.5 m, no pitch in any photo), not slate'},
    pink: {slot: 'paint', why: 'the red painted HUIS VAN DE WIJK box sign on the SW canopy (Commons Europaschool pic3)'},
  },
  'andreas-ensemble': {
    sandstone: {slot: 'brick', why: 'the WestCord Fashion Hotel tower: buff brick that reads ochre-yellow in sun (w12-90 sunlit brick #e4c9a0, Lab h 82; w06-90 upper storeys), drawn apart from the warm red-brown Lelylaan bar and west wing brick'},
  },
  'hotel-v-frederiksplein': {
    stone: {slot: 'stone', measured: '#e2d8c2', why: 'the cream painted stone of the pilasters, aedicules, cornice and dormers (w01-346 2022 and 2018 crops, w02-255 2016 sunlit lifted to overcast)'},
    sandstone: {slot: 'stone', measured: '#aca28d', why: 'palette name only: the grey-beige stone cladding of the ground storey, rusticated piers and fascia (w01-346 2022, 2024 Huidekoperstraat rectification), not buff brick'},
    ochre: {slot: 'door', why: 'palette name only: the varnished timber side door on the Weteringschans (w01-346), not render'},
    bronze: {slot: 'paint', why: 'black painted iron balconies, gate and lamps (w01-346, w02-255)'},
    slate: {slot: 'slate', measured: '#5d5b58', why: 'the grey slate roofs and dormer cheeks (w01-346 2018 leaf-off, w02-255 2016): the city slate cell read blue-grey in game'},
  },
  'sarphatistraat-47': {
    sandstone: {slot: 'stone', measured: '#9a8f84', why: 'palette name only: the grey granite of the ground zone, its band and piers (w01-162 2022 overcast #60564c lifted, 2024 rectification), not buff brick'},
    greyBrick: {slot: 'brick', measured: '#6a4a3a', why: 'palette name only: the darker patterned brick panels between the storey windows (w01-162 2022 #45362c lifted)'},
    stone: {slot: 'stone', measured: '#b8ab95', why: 'the pale stone cornice, coping, pier caps and sills (2024 rectification), not render'},
    slate: {slot: 'roofTile', measured: '#68625a', why: 'palette name only: the dark grey-brown tiled hipped roof (w01-162 2022 #625e4e, lifted slightly; #7c7466 read light tan in the camera-matched render), not slate'},
    concrete: {slot: 'paint', why: 'palette name only: the pale painted art panels in the upper lights of the eight tall windows (w01-162 2022)'},
    pink: {slot: 'paint', why: 'painted shapes on the art panels'}, blue: {slot: 'paint', why: 'painted shapes on the art panels'},
    ochre: {slot: 'paint', why: 'painted shapes on the art panels'}, green: {slot: 'paint', why: 'painted shapes on the art panels'},
    bronze: {slot: 'paint', why: 'palette name only: the dark bronze plaque by the middle zone (2024)'},
    red: {slot: 'paint', why: 'the red citizenM sign (2022) and red shapes on the art panels'},
    copper: {slot: 'door', why: 'palette name only: the red-brown timber doors of the end bays (2024), not metal'},
  },
  'koetshuis-keizersgracht-607': {
    brick: {slot: 'brick', measured: '#8e7b69', why: 'the grey-brown brick of the front (w02-193 2023 sunlit #a38e77, 2019 overcast #635952), authored cooler than the sunlit crop for the game lighting'},
    white: {slot: 'stone', measured: '#ecebe4', why: 'palette name only: the white painted stone of the pilasters, entablature, window surrounds, slabs, hoods, cornice and the middle dormer (2023 sunlit #f6f6e9)'},
    stone: {slot: 'stone', measured: '#a9a69c', why: 'the grey stone plinth course and pilaster feet (2019 and 2023 crops)'},
    slate: {slot: 'slate', measured: '#62676a', why: 'the grey roof and the side dormer cheeks (2023 crop #6d7273)'},
    dark: {slot: 'door', why: 'palette name only: the dark green-grey timber carriage door and side doors (2023 #464745)'},
    frame: {slot: 'frame', why: 'the dark window frames, mullions and transoms'},
    bronze: {slot: 'paint', why: 'palette name only: black painted iron railings and lanterns'},
    concrete: {slot: 'stone', measured: '#e8e7df', why: 'palette name only: the white painted stone of the three dormers (2019, 2023), not concrete'},
  },
  'huis-fuld': {
    ochre: {slot: 'stucco', measured: '#e2e0d5', why: 'palette name only: the cream render and sandstone of the fronts, quoins, bands, cornice, columns and balcony (2018 shaded #989c87 cream-grey, 2020 sunlit near white); authored a step cooler for the game light'},
    white: {slot: 'stucco', measured: '#e9e7dd', why: 'palette name only: the white window architraves, sills and door surround (2020)'},
    concrete: {slot: 'stucco', measured: '#d3cfc1', why: 'palette name only: the stucco relief (garlands, consoles, medallions, crest), a shade darker than the render so it reads'},
    stone: {slot: 'stone', measured: '#8e8c86', why: 'the grey stone basement and stoop cheeks (2018)'},
    greyBrick: {slot: 'stone', measured: '#a19f97', why: 'palette name only: the grey stone steps and landing of the stoop (2020)'},
    slate: {slot: 'slate', measured: '#5b5e60', why: 'the grey tiled hipped roof (2024 w01) and the dark pier and chimney caps'},
    dark: {slot: 'door', why: 'palette name only: the dark green-black panelled front door (2018 #181f15) and the yard gates'},
    frame: {slot: 'frame', measured: '#e6e4da', why: 'the white sashes, mullions and transoms (2020)'},
    bronze: {slot: 'paint', why: 'palette name only: black cast-iron stoop railings, cellar bars, gates and the lantern arch'},
  },
  'old-bell-rembrandtplein': {
    brick: {slot: 'brick', measured: '#ad6a55', why: 'the light red brick of both fronts ("lichtrode baksteen"; 2022 overcast crop #6e4b39 hue 21, 2018 sunlit crop #f9b380 hue 25, overexposed), authored between them and a step bluer for the warm game light'},
    concrete: {slot: 'stone', measured: '#d9d3c4', why: 'palette name only: the pale stone speklagen every 0.82 m, the metope panels and gable bands (2018 sunlit #f6e9bd, 2022 #816e59 in shade)'},
    stone: {slot: 'stone', measured: '#a3a49d', why: 'the grey natural-stone ground storey, piers and cordon (2022 overcast #76776d, hue 74), authored lighter'},
    sandstone: {slot: 'stone', measured: '#cdc7b8', why: 'the light stone aedicules, sills, balcony, half-columns, gable copings and the oriel console (2022 #928c79 overcast)'},
    greyBrick: {slot: 'stone', measured: '#bdb6a6', why: 'palette name only: the carved stone consoles, panels, medallions and oriel friezes, a step darker than the surrounds for their shadowed relief'},
    blue: {slot: 'stucco', measured: '#d4cfc3', why: 'palette name only: the light painted timber eaves, beam ends and dormer caps (2022 #90806c in the eaves shadow)'},
    slate: {slot: 'slate', measured: '#5e666b', why: 'the grey shingled mansard, dormer cheeks and the flat roof (2025 blue-grey band behind the eaves)'},
    frame: {slot: 'frame', why: 'white window frames and sashes'},
    bronze: {slot: 'paint', why: 'palette name only: black wrought-iron balcony panels, lead lines and the bell bracket'},
    gold: {slot: 'paint', measured: '#c49a3a', why: 'the gilt "the old Bell" letters on the cordon (2025 #767d6b in evening light)'},
    red: {slot: 'paint', measured: '#c2333b', why: 'the red CITY / HOTEL enamel boards (2022 #b05b5e)'},
    white: {slot: 'paint', why: 'palette name only: the white board letters and the cream enamel beer plaques'},
    green: {slot: 'paint', measured: '#2f5446', why: 'the dark green shop fascias, board borders and the hotel entrance'},
    dark: {slot: 'door', measured: '#5c3527', why: 'palette name only: the red-brown panelled shop fronts and corner door (2022 #433324 in shade)'},
    ochre: {slot: 'paint', why: 'palette name only: the painted pictures in the shop panelling and on the plaques'},
    copper: {slot: 'accent', measured: '#b0763e', why: 'the copper bell at the corner entrance ("een koperen klok in een beugel")'},
    pink: {slot: 'brick', why: 'palette name only: the recessed panels of the gable, brick in shadow'},
    glass: {slot: 'glass', why: 'window glass'},
  },
  'hajenius-rokin': {
    stone: {slot: 'stone', measured: '#cfc6b2', why: 'the light sandstone of the Hajenius front (2025 overcast crop #c5d0b8, 2018 sunlit #fefcd8; authored between them)'},
    sandstone: {slot: 'stone', measured: '#a9a596', why: 'palette name only: the shaded stone of the pilaster panels, capitals, paterae, cartouche and end-gable mouldings (2025 #a5b3a8, 2018 #dfd7c4 in the reveals)'},
    slate: {slot: 'slate', measured: '#62696d', why: 'the slate mansard and the shell roofs (2025 #6b7c82, 2018 #929797)'},
    concrete: {slot: 'stucco', measured: '#e8e4d6', why: 'palette name only: the cream painted front of the bell-gable house and its mouldings, balconies and awning stripes (2018)'},
    greyBrick: {slot: 'brick', measured: '#3a3d40', why: 'palette name only: the black painted brick of the neck-gable house (2025 #51585d, 2018 #686462 lit)'},
    glass: {slot: 'glass', why: 'window glass'},
    frame: {slot: 'frame', measured: '#7a3a38', why: 'the dark red window frames of the Hajenius front (2018 sunlit; 2025 overcast #3b4344)'},
    white: {slot: 'paint', measured: '#ebe6d6', why: 'palette name only: the cream sun blinds drawn down in the Hajenius windows (2018 #faecc7, 2025 #b7c1a7) and the white frames of the two narrow houses'},
    red: {slot: 'paint', measured: '#b8323a', why: 'palette name only: the red awnings, shop frames and the red shutter door (2018 #fc455b sunlit, #c8123e on the shutter; 2025 #a36575 overcast)'},
    ochre: {slot: 'paint', measured: '#e2b64a', why: 'palette name only: the yellow stripes of the cream house\'s markiezen (2018)'},
    copper: {slot: 'door', measured: '#6b4a36', why: 'palette name only: the varnished wooden door of the end bay (2025 #675040, 2018 #806757)'},
    dark: {slot: 'paint', why: 'palette name only: the cream house\'s dark sign band'},
    bronze: {slot: 'paint', why: 'palette name only: the black iron balcony rails and the roof finials'},
  },
  'metz-keizersgracht-455': {
    stone: {slot: 'stone', measured: '#cbbd9c', why: 'the pale sandstone of both fronts, the chamfer and the tower (2025 Keizersgracht face crop #56503d in shade, #fceaaf in sun; authored between them for the game light)'},
    sandstone: {slot: 'stone', measured: '#a39578', why: 'palette name only: the shaded stone of the pier bands, pilaster panels, reliefs and balusters (2025 crop, the reveals a step under the face)'},
    ochre: {slot: 'stone', measured: '#b0a07e', why: 'palette name only: the carved caryatids and the chamfer figures, warmer than the walls (2022 w03-175)'},
    slate: {slot: 'slate', measured: '#555b5a', why: 'the slate mansard skins and the glazed storey body (2025 crop #4b514b)'},
    concrete: {slot: 'slate', measured: '#8e959c', why: 'palette name only: the grey lead of the bell dome, the lucarne hoods and the cap dome (2022 pitched tower view #8b95a5)'},
    glass: {slot: 'glass', why: 'window glass and the glazed roof storey'},
    frame: {slot: 'frame', measured: '#4a3a32', why: 'the dark brown window frames and the door transom (2025 crop)'},
    dark: {slot: 'frame', measured: '#2a2a26', why: 'palette name only: the black frames of the two-storey shopfront, the clock faces and the lantern core (2025 crop #1c1d14)'},
    red: {slot: 'door', measured: '#6b3f22', why: 'palette name only: the varnished wooden double doors (2025 crop #251708 in shade, #e0ac81 lit)'},
    pink: {slot: 'paint', measured: '#dedbd2', why: 'palette name only: the pale METZ roof letters (2022 aimed view)'},
    white: {slot: 'paint', measured: '#e8e6df', why: 'palette name only: the white panel over the chamfer door (2022 w03-175)'},
    bronze: {slot: 'paint', why: 'palette name only: the dark painted steel of the sign arc, glazing posts, lanterns and the spike'},
  },
  'leidsestraat-1': {
    stone: {slot: 'brick', measured: '#d3c6ae', why: 'palette name only: the white glazed brick of the piers, attic and shell (2020 overcast crop #a39483-#a5998c), authored lighter for the game light'},
    ochre: {slot: 'brick', measured: '#c4a46a', why: 'palette name only: the coloured (yellow) glazed brick courses and the yellow pier bases (2020 aimed view #7e694b in shade)'},
    sandstone: {slot: 'stone', measured: '#c8c2b4', why: 'palette name only: the natural stone ledges, balustrade band, sills and pier caps (2020 #b1aca2)'},
    bronze: {slot: 'frame', measured: '#5b625f', why: 'palette name only: the dark iron frames, beams and cast-iron colonnettes (2020 #595c5b), authored a step lighter so the frames read against the glass'},
    red: {slot: 'paint', measured: '#332c2a', why: 'palette name only: the dark brown shop fascia and the canopy under the corner oriel (2020 #3f3834, 2017 #353835; canopy #100b0d in shade)'},
    copper: {slot: 'accent', measured: '#4e4a47', why: 'the copper-clad cornice overhang, dark with age (2020 #524b4c)'},
    concrete: {slot: 'stucco', measured: '#dedbd0', why: 'the white stuccoed front of the three-axis house in the same pand (2017 #979587 overcast)'},
    frame: {slot: 'frame', measured: '#e6e3da', why: 'the white attic and house window frames (2020)'},
    glass: {slot: 'glass', why: 'window glass'},
    slate: {slot: 'slate', why: 'palette name only: the shingled pyramidal roof (not visible from the street; register: shingles)'},
    brick: {slot: 'brick', why: 'palette name only: the party and rear walls'},
    greyBrick: {slot: 'paint', measured: '#7d6f63', why: 'palette name only: the tiled frieze and panel row (2020 #6f6862)'},
  },
  'leidsestraat-40': {
    brick: {slot: 'brick', measured: '#9a5a3e', why: 'the orange-red brick of both fronts and the gable (2025 overcast look #5c422e-#5c3c27; the sunny 2016 crop clips), authored lighter for the game light'},
    stone: {slot: 'stone', measured: '#cdc5ad', why: 'the light stone bands, hoods, cornice, sills and quoins (2016 #c1b991 in sun, desaturated), and the cream stone ground storey round the arches (2016 #fcfdf1 in sun, read as cream)'},
    greyBrick: {slot: 'stone', measured: '#a9aca3', why: 'palette name only: the grey carved corner consoles and the bust niche (2025 #4e5346 overcast)'},
    concrete: {slot: 'paint', measured: '#e2e0d8', why: 'palette name only: the white-painted shopfront and its joinery (stiles, rails, the arch transoms and stallrisers; 2016 #fdfdf8 in sun), the corner door case and the bust (2016)'},
    red: {slot: 'paint', measured: '#7a2e35', why: 'palette name only: the oxblood timber oriel turret and the small roof dormer (2024 #522b36, 2016 #bc8e8f in sun)'},
    pink: {slot: 'paint', measured: '#5c2229', why: 'palette name only: the darker oxblood trim, bands and frames of the turret (2025 #3b1d19)'},
    frame: {slot: 'frame', measured: '#a0402f', why: 'the red-painted window frames (2016 #ec7d5f in sun, 2025 #5b3d28 overcast)'},
    glass: {slot: 'glass', why: 'window glass'},
    slate: {slot: 'slate', measured: '#55585b', why: 'the slate roof behind the eaves (2024)'},
    copper: {slot: 'accent', measured: '#8a8d8c', why: 'palette name only: the zinc-grey spire of the turret (2016 #7e7f7a-#85847b)'},
    gold: {slot: 'glass', measured: '#9a8a5c', why: 'palette name only: the stained-glass fanlights over the arched shop windows (2016 #998a6a)'},
    sandstone: {slot: 'stone', measured: '#c2b48c', why: 'palette name only: the sculpted frieze, the figure mullions and keystones (2016 #f1e1a3 in sun)'},
    bronze: {slot: 'paint', why: 'palette name only: the wrought-iron wall anchors and the spire finial'},
  },
  'de-zonne-wijzer': {
    brick: {slot: 'brick', measured: '#7c5e52', why: 'the dark brown brick of every front, the courses, piers and parapets: white-referenced on the eave in the 2025 morning crop (#636262 against eave #afd1df), 2022 alt #403736 in shade'},
    white: {slot: 'frame', measured: '#e6e4dc', why: 'palette name only: the white eave slab and the white window frames (2025 white reference)'},
    concrete: {slot: 'bitumen', measured: '#b4aca0', why: 'palette name only: the gravelled flat roofs (PDOK orthophoto)'},
    stone: {slot: 'stone', measured: '#8a857c', why: 'palette name only: the worn brick-and-stone front steps (2025)'},
    ochre: {slot: 'door', measured: '#6a4433', why: 'palette name only: the varnished timber front door (2025 #46413f, white-referenced)'},
    green: {slot: 'paint', measured: '#4f4c40', why: 'palette name only: the grey-brown louvred shutters (2022 #3b362b)'},
    dark: {slot: 'paint', measured: '#2f2c29', why: 'palette name only: the shutter slats and basement light recesses'},
    glass: {slot: 'glass', why: 'window glass'},
  },
  'monument-indie-nederland': {
    brick: {slot: 'brick', measured: '#6a5248', why: 'the brown brick of the arcaded wall, its curled ends, the planter walls, the quay wall and the pavilions: 2022 w01-247 #655c50 on the lit coping face, #443e3c in shade; 2021 canal #594f45'},
    ochre: {slot: 'brick', measured: '#5a4a3e', why: 'palette name only: the darker brick of the twin column (2022 w01-247 #514838 half-lit)'},
    stone: {slot: 'stone', measured: '#a79b8e', why: 'the light stone pedestal, the cladding behind the column foot, the pond kerb and the benches (2022 w01-247 #a79b8e)'},
    greyBrick: {slot: 'stone', measured: '#b9b1a4', why: 'palette name only: the stone woman and the two lions, a step lighter than the pedestal (2025 frontal view, backlit)'},
    white: {slot: 'frame', measured: '#e4e4de', why: 'the white fascia under the pavilion eaves (2021 w10-247, sky-white #fdfefe beside it)'},
    concrete: {slot: 'accent', measured: '#c4c5c0', why: 'palette name only: the light metal ring arch and rays of the crown (thin against the sky in the 2025 frontal view; not measurable, set light grey)'},
    dark: {slot: 'paint', measured: '#3e3935', why: 'palette name only: the dark coping of the wall and the pavilion windows (2022 w01-247 #4b453f)'},
    blue: {slot: 'paint', measured: '#4a6470', why: 'palette name only: the pond water (2025 frontal view #415463)'},
    green: {slot: 'paint', measured: '#3f4a33', why: 'palette name only: the hedge along the top of the quay wall (2021 canal panoramas)'},
    slate: {slot: 'slate', measured: '#5d5348', why: 'the brown tiles of the pavilions\' fin roofs (2021 w10-247 #5d5348)'},
  },
  'raadhuisstraat-52': {
    brick: {slot: 'brick', measured: '#935f4f', why: 'the red brick of both fronts, the oriels and the gable: white-referenced on the frames in the 2021 overcast crop (#815950 against frames #d9d4c8), a step lighter for the game light; 2019 sunlit #a56f5b and 2017 canal #af7e68 read lighter in sun (the first #a8705c rendered orange beside the 2021 photo)'},
    stone: {slot: 'stone', measured: '#c4c0b0', why: 'the light stone lintels, sills, gable edging, pinnacles, bands, corbels and the canted oriel (2019, 2021)'},
    frame: {slot: 'frame', measured: '#e2ddd2', why: 'the white window frames, sashes, shop joinery, eaves cornices and dormer (2021 #d9d4c8 white reference)'},
    green: {slot: 'brick', measured: '#637161', why: 'palette name only: the green glazed brick of the ground arches and the courses (2019, 2021)'},
    dark: {slot: 'paint', measured: '#3a3734', why: 'palette name only: the dark shop fascia board (2021)'},
    concrete: {slot: 'paint', measured: '#e8e4da', why: 'palette name only: the pale fascia lettering (2021)'},
    glass: {slot: 'glass', why: 'window glass'},
    slate: {slot: 'slate', measured: '#55585a', why: 'the slate roofs and the roof seen beyond the gable rakes (2019)'},
    bronze: {slot: 'paint', measured: '#2f2f2d', why: 'palette name only: the black ironwork of the balconettes, the oriel balcony railing and the gable hoist bars'},
  },
  'dikker-thijs-leidsestraat': {
    brick: {slot: 'brick', measured: '#8c6452', why: 'the brown-red brick of both fronts, piers, oriels and parapets: stone-referenced, brick over the sign band in the 2017 overcast aimed view (#524942 / #797764 = 0.68, 0.61, 0.65) times the authored stone, hue from the 2016 sunlit Leidsestraat crop (#c1a88e)'},
    stone: {slot: 'stone', measured: '#c4bba6', why: 'the light stone sign band, oriel bands, colonnettes, modillions, corona and pier dots (2016 #9d9a8c in shade, 2017 #6e6250 overcast), authored a step lighter for the game light'},
    greyBrick: {slot: 'stone', measured: '#4a4a46', why: 'palette name only: the dark rusticated granite ground-storey piers (2017 #43423d, 2016 #3d3e3e) and the parapet holes in shadow'},
    dark: {slot: 'stone', measured: '#3a322e', why: 'palette name only: the shadowed loggia soffit and the dark fascia over the shop windows (2016 soffit #3d302a)'},
    bronze: {slot: 'stone', measured: '#2e2c2a', why: 'palette name only: the near-black sunk joints between the granite blocks of the ground-storey piers (2017 joints #2a2927)'},
    red: {slot: 'frame', measured: '#6b3a2e', why: 'palette name only: the red-brown shop and mezzanine joinery (2025 #5b3a2f in shade)'},
    frame: {slot: 'frame', measured: '#4a554f', why: 'the dark green-grey oriel and loggia window frames (2025 mezzanine #454c4e, 2016 zoomed oriel)'},
    glass: {slot: 'glass', measured: '#56616b', why: 'the shop, mezzanine and oriel glazing, which reflects the sky in every crop (2016 mezzanine #5c6670, 2017 oriels #4f5a63); the default dark glass made the ground storey read as one black mass at gallery size'},
    sandstone: {slot: 'stone', measured: '#dedad0', why: 'palette name only: the white-painted roof balustrade (2016 and 2025 crops, near white)'},
    concrete: {slot: 'paint', measured: '#efede6', why: 'palette name only: the white Dikker & Thijs script lettering on the sign band (2017, 2016)'},
    slate: {slot: 'slate', measured: '#55585a', why: 'the hipped roof behind the balustrade (not seen in the crops; dark grey)'},
  },
  'amstel-179': {
    brick: {slot: 'brick', measured: '#6d5d5a', why: 'the dark purple-brown brick of the 1872 house (2019 sunlit Amstel crop #5c5b55-#585153, 2021 aimed view #645e65), authored a step lighter for the game light'},
    stone: {slot: 'stucco', measured: '#dcd4bf', why: 'the cream stucco window surrounds, hoods, cornice, consoles and dormers (2021 #ccc1a1 sunlit; 2019 #90908a in shade)'},
    sandstone: {slot: 'stucco', measured: '#dbd1b5', why: 'palette name only: the cream-painted 1927 extension and the strip beside the house (2025 crop in shade, 2024 #fefeae washed out), authored between them'},
    greyBrick: {slot: 'paint', measured: '#4f565b', why: 'palette name only: the grey-painted cafe fascia, pilasters and Amstel ground storey (2021 #606360, 2025 #384b54 in shade)'},
    dark: {slot: 'door', measured: '#26292c', why: 'palette name only: the black house door on the Amstel (2021)'},
    gold: {slot: 'accent', measured: '#bb9b57', why: 'palette name only: the gold Bar Lempicka letters (2025)'},
    red: {slot: 'accent', measured: '#c44c32', why: 'palette name only: the red-orange cafe flags (2024 #d5573a)'},
    bronze: {slot: 'paint', measured: '#262829', why: 'palette name only: the black fascia panels and name board, the black canvas awnings (2025 #191e27, 2024 #211e10), the iron balconette and flag poles'},
    slate: {slot: 'slate', measured: '#565c63', why: 'the slate mansard, dormer roofs and the 3DBAG house roof'},
    concrete: {slot: 'bitumen', why: 'palette name only: the flat roof of the 1927 extension'},
    glass: {slot: 'glass', measured: '#2f3a44', why: 'window and cafe glass'},
    frame: {slot: 'frame', measured: '#e2ddd0', why: 'the light window frames, transoms and mullions (2019 crop)'},
  },
  'rokin-102-leesmuseum': {
    brick: {slot: 'brick', measured: '#946a55', why: 'the rose-brown brick of the front and the shell (2022 overcast #64544b, 2021 #5f4c45, 2025 sun #73706e), authored lighter and a step warmer for the game light after the 2024 frontal frame'},
    stone: {slot: 'stone', measured: '#c9c1b0', why: 'the light buff stone of the archivolts, bands, quoins, balcony, consoles and copings (2022 #787268 overcast, 2025 #a0aea5 sky-tinted)'},
    sandstone: {slot: 'paint', measured: '#e4e0d6', why: 'palette name only: the white-painted bracketed cornices of the middle and the tower (2025 #cedbdc)'},
    white: {slot: 'frame', measured: '#e4e0d6', why: 'the white dormer frames'},
    red: {slot: 'roofTile', measured: '#80574c', why: 'the red-brown pantiles of the roofs and the tower pyramid (2025 #635e5b, 2021 #564f4e overcast), warmed to the tile red the crops show'},
    greyBrick: {slot: 'stone', measured: '#77797a', why: 'palette name only: the grey hard-stone plinth (2022 #5b5b5a)'},
    frame: {slot: 'frame', measured: '#ddd8cc', why: 'the cream window frames'},
    glass: {slot: 'glass', measured: '#39424a', why: 'window glass'},
    ochre: {slot: 'door', measured: '#6c4838', why: 'palette name only: the panelled oak doors (2022 #462f26)'},
    bronze: {slot: 'paint', measured: '#2a2c2d', why: 'palette name only: the wrought-iron railings, balconettes, window bars and the tower finial'},
    slate: {slot: 'slate', measured: '#5a5f63', why: 'the zinc dormer cheeks and caps (2025 #555a59)'},
    dark: {slot: 'door', measured: '#2b2d2e', why: 'palette name only: the black shop-window frames'},
    green: {slot: 'paint', measured: '#3a3836', why: 'palette name only: the dark capitals of the GEBOUW LEESMUSEUM plaque'},
    concrete: {slot: 'bitumen', measured: '#6f6d6a', why: 'palette name only: the flat rear roofs'},
  },
  'herengracht-179': {
    stone: {slot: 'stone', measured: '#b1a996', why: 'the buff-grey tuff and limestone of the bank front, gables, tower, piers, cornice and window mullions (aimed view #716f66 overcast, 2021 crop #676259), authored lighter for the game light'},
    sandstone: {slot: 'stone', measured: '#9e9684', why: 'palette name only: the shaded stone of the hood moulds, bed mould, copings and the tympanum'},
    greyBrick: {slot: 'stone', measured: '#7e8183', why: 'palette name only: the blue-grey hard stone of the rusticated souterrain, water table and plinths (2021 #434548, #3f3f3a in shade)'},
    brick: {slot: 'brick', measured: '#6c4a47', why: 'the purple-red brick of the office block and the rest of the pand (2021 #56484d, #4f4143)'},
    concrete: {slot: 'stone', measured: '#bdb4a6', why: 'palette name only: the light stone bands, sills and cornice of the brick office block (2021 #786f6b), and the flat roofs'},
    slate: {slot: 'slate', measured: '#555b62', why: 'the grey-blue slate roofs, dormers and tower hip (register: grijsblauwe leien; 2021 #4d5156-#52565b)'},
    glass: {slot: 'glass', measured: '#2f3a44', why: 'window glass'},
    frame: {slot: 'frame', measured: '#3f4743', why: 'the dark green-grey window frames of the bank'},
    white: {slot: 'frame', measured: '#e2dfd6', why: 'palette name only: the white cross-window frames of the brick block and the dormer trim'},
    dark: {slot: 'door', measured: '#2a2d30', why: 'palette name only: the dark panelled doors and the entrance porch (2021 #141518)'},
    bronze: {slot: 'paint', measured: '#262829', why: 'palette name only: the wrought-iron fence and the souterrain window bars'},
  },
  'muntplein-1': {
    brick: {slot: 'brick', measured: '#8a5546', why: 'the red brick of both fronts, the turret and the shell (2022 overcast frontal crop #603f30-#614133, 2024 dusk #4f2b13), authored lighter and a step bluer for the game light'},
    stone: {slot: 'stone', measured: '#bdb5a6', why: 'one step under the first #cbc6ba so the front reads mostly red brick (r18 review): the light stone of the rusticated piers, window surrounds, cornice, dormer gables and turret bands (2022 #96948c overcast)'},
    sandstone: {slot: 'stone', measured: '#9d9585', why: 'palette name only: the shaded stone of the rustication joints, colonnettes, masks and carved panels (2022 #766d61 in the reveals)'},
    greyBrick: {slot: 'stone', measured: '#6c6b69', why: 'palette name only: the dark grey stone plinth (2022 #514c48)'},
    slate: {slot: 'slate', measured: '#55595e', why: 'the slate mansard and the turret cone (2022 #55514e)'},
    frame: {slot: 'frame', measured: '#e2ded3', why: 'the cream window frames, mullions and the flat dormer posts (2022)'},
    ochre: {slot: 'brick', measured: '#c4a978', why: 'palette name only: the yellow brick of the diaper friezes and the spandrel courses (2022)'},
    blue: {slot: 'paint', measured: '#21509e', why: 'palette name only: the blue DIAMOND FACTORY fascia board (2025 #1c4d9c)'},
    white: {slot: 'paint', measured: '#e4e0d6', why: 'palette name only: the cream-painted flat dormer on the Amstel mansard (2022)'},
    concrete: {slot: 'paint', measured: '#eeeeea', why: 'palette name only: the white lettering of the DIAMOND FACTORY fascia (2025)'},
    dark: {slot: 'door', why: 'palette name only: the dark Amstel 2 door and the carved door lettering'},
    bronze: {slot: 'paint', why: 'palette name only: the turret finial'},
  },
  'batavia-prins-hendrikkade': {
    brick: {slot: 'brick', measured: '#4a3a30', why: 'the very dark purple-brown brick of the Amsterdam School front (2025 north-shade crop #363b42-#3a3d43, 2024 #261d0e-#2e2112 underexposed), authored lighter and warmer for the game light'},
    red: {slot: 'brick', measured: '#6a4a38', why: 'palette name only: the reddish-brown brick coping, bands, sills and ribs (2024 #4a3828)'},
    sandstone: {slot: 'brick', measured: '#5a4636', why: 'palette name only: the sculpted brick relief panels under the second-storey windows (2024 #261d0e in shade)'},
    slate: {slot: 'bitumen', measured: '#4f4a48', why: 'the flat roof behind the parapet (not seen from the street)'},
    frame: {slot: 'frame', measured: '#8a7658', why: 'the brown-painted window frames (2024 #2e2112 in shade, lighter in the aimed view)'},
    ochre: {slot: 'door', measured: '#9a7448', why: 'palette name only: the pale oak double entrance door (2025 aimed view; 2024 #4a2d10 underexposed)'},
    gold: {slot: 'paint', measured: '#c8b07a', why: 'palette name only: the gilt GEBOUW BATAVIA capitals on the entrance hood (2025)'},
    dark: {slot: 'paint', measured: '#26292b', why: 'palette name only: the black iron gate at the foot of the stair shaft and the shadowed parapet arches'},
  },
  'lloyd-prins-hendrikkade-33': {
    brick: {slot: 'brick', measured: '#a58f75', why: 'the yellow-buff brick of the bays and giant pilasters on both fronts (2016 sunlit crops #a18b72 north, #a99378 east)'},
    stone: {slot: 'stone', measured: '#d0c2ad', why: 'the light sandstone of the rusticated ground storey, end bays, entrance risalit, cornice, gables and belvedere (2016 #d4c4b1 east, #cdbfa8 north)'},
    sandstone: {slot: 'stone', measured: '#b2a48f', why: 'palette name only: the shaded stone of the rustication joints, cartouches, consoles and capitals (2016 in the reveals)'},
    slate: {slot: 'slate', measured: '#58544b', why: 'the dark weathered segmental dormer hoods (2016 #58544b)'},
    greyBrick: {slot: 'slate', measured: '#838380', why: 'palette name only: the grey dome of the belvedere (aimed view b_20250109_1300_Track01_Sphere_00091)'},
    frame: {slot: 'frame', measured: '#e6e0d4', why: 'the cream window frames (2016, overexposed; estimated from the shaded sides)'},
    concrete: {slot: 'paint', measured: '#f2f1ec', why: "palette name only: the white art'otel letters and the glazing bars (2016)"},
    red: {slot: 'paint', measured: '#c8323a', why: "palette name only: the red apostrophe of the art'otel lettering (2016)"},
    bronze: {slot: 'paint', measured: '#67645d', why: 'palette name only: the dark iron balcony railings and the lantern finial (2016 sunlit)'},
    dark: {slot: 'door', measured: '#2b2d2e', why: 'palette name only: the dark entrance door of no. 33 (2016 #252c2e) and the belvedere interior'},
  },
  'spuistraat-172': {
    sandstone: {slot: 'stone', measured: '#b2a690', why: 'the buff sandstone of all fronts, pilasters, hoods, cornices and dormers (2021 w06 sunlit #a19681, 2018 w03 shade #757162-#888373, 2019 overcast w01 #706859-#786e5d), authored lighter for the game light'},
    greyBrick: {slot: 'stone', measured: '#7d807c', why: 'palette name only: the grey rusticated granite plinth and arch surround (2018 w03 #555951, 2021 w06 #5f6260), authored lighter'},
    blue: {slot: 'stone', measured: '#5a5d5b', why: 'palette name only: the plinth joints, the dark granite base of the pale Singel block and the arch reveal'},
    glass: {slot: 'glass', measured: '#2f3a42', why: 'window glass'},
    bronze: {slot: 'frame', measured: '#4a3a2e', why: 'the dark brown window frames (2025 aimed views)'},
    slate: {slot: 'slate', measured: '#55595a', why: 'the slate mansards and tower roofs (2021 w02 alt #525755)'},
    ochre: {slot: 'bitumen', measured: '#4b4d4e', why: 'palette name only: the flat roof behind the mansards'},
    copper: {slot: 'paint', measured: '#6f9c8c', why: 'palette name only: the green copper cap of the crown cornice and the mansard ridges (2021 w02 alt)'},
    white: {slot: 'stone', measured: '#c9c4b6', why: 'palette name only: the pale travertine-like cladding of the Singel block on edge 6 (w07 2023)'},
    red: {slot: 'door', measured: '#3a2e26', why: 'palette name only: the dark doors, the gateway and the window bars'},
  },
  'weesperplein-4': {
    brick: {slot: 'brick', measured: '#b0866c', why: 'the orange upper brick of both fronts, the tower drum and the shell (2025 sunlit #e6cda9, 2016 overcast #7b5f49-#876c57), authored between the two; #b37a58 read too dark and brown in the r21 blind, #c08460 read too saturated orange in game (#de9467 lit), so the same lightness less saturated'},
    red: {slot: 'brick', measured: '#9a5c48', why: 'palette name only: the red lower brick of the bel-etage under the tile courses (2025 sunlit #daa68e, 2016 overcast #6c4534), desaturated with the upper brick'},
    stone: {slot: 'stone', measured: '#d3cbb9', why: 'the light stone of the sills, coping, balustrades, consoles, segmental heads and the lettered panel (2025 sill band #cdb29d)'},
    greyBrick: {slot: 'stone', measured: '#8d9087', why: 'palette name only: the grey-green natural stone plinth (2016 #5f6160, 2025 #69705c), authored lighter'},
    green: {slot: 'accent', measured: '#4f8f80', why: 'palette name only: the turquoise glazed-tile courses (2016 #5b6c63, 2025 shade #3c4b47) and the tableau figures'},
    copper: {slot: 'slate', measured: '#86bdb4', why: 'the green copper dome and dial-gablet caps (2024 #8ac1bd-#7da9a8)'},
    glass: {slot: 'glass', measured: '#343e47', why: 'window glass'},
    frame: {slot: 'frame', measured: '#e8e6dc', why: 'the cream window frames of the upper floors (2025 #f7f8f8)'},
    bronze: {slot: 'frame', measured: '#36443f', why: 'palette name only: the dark green frames of the big bel-etage windows (2016 #303838)'},
    canopyGlass: {slot: 'paint', measured: '#3c4640', why: 'palette name only: the dark clock dials (2024 #6e7970 in haze) and the black iron railings'},
    gold: {slot: 'paint', measured: '#c9a55a', why: 'palette name only: the gilt dial rings and hands and the finial'},
    slate: {slot: 'bitumen', measured: '#5c5b58', why: 'palette name only: the flat roofs'},
    pink: {slot: 'roofTile', measured: '#9a4a33', why: 'palette name only: the red pantile roofs of the low 1910 wings (2016 w04 crop)'},
    ochre: {slot: 'paint', measured: '#4a5054', why: 'palette name only: the dark zinc and fins of the 1990 roof storey (2017 #747768 in haze; w05 2025 louvres #3e4447-#575d5e), darker than the haze read so the storey sits back'},
    concrete: {slot: 'paint', measured: '#d8dad5', why: 'palette name only: the white canopies of the 1990 roof storey (2017 #d1d7af in sun glare)'},
    sandstone: {slot: 'door', measured: '#3b2f27', why: 'palette name only: the dark doors and the side-street gateway'},
    blue: {slot: 'paint', measured: '#6b675e', why: 'palette name only: the grey lettering of BEURS VOOR DEN DIAMANTHANDEL and INCASSO-BANK (2024 #78766f)'},
  },
  'weesperzijde-23': {
    brick: {slot: 'brick', measured: '#87695f', why: "the red-brown brick of the main block (2022 w01 pano)"},
    red: {slot: 'brick', measured: '#b8735a', why: "palette name only: the redder brick of Swammerdamstraat 40"},
    stone: {slot: 'stone', measured: '#e9e4d8', why: "the cream stone bands, arches, pediments, gable copings and cornice"},
    greyBrick: {slot: 'stone', measured: '#9a978e', why: "palette name only: the grey stone plinth"},
    frame: {slot: 'frame', measured: '#f0eee8', why: "the white window frames"},
    glass: {slot: 'glass', measured: '#343e47', why: "window glass"},
    dark: {slot: 'door', measured: '#2b2b2d', why: "palette name only: the dark doors and caf\u00e9 shopfront frames"},
    bronze: {slot: 'paint', measured: '#2e3332', why: "palette name only: the black iron balcony railings and anchors"},
    slate: {slot: 'slate', measured: '#5d6063', why: "the grey slate hipped roof and gables"},
    concrete: {slot: 'bitumen', measured: '#6f6d69', why: "palette name only: the flat roofs behind"},
    ochre: {slot: 'stone', measured: '#d6c39a', why: "palette name only: the ochre bands of Swammerdamstraat 40"},
  },
  'prinsengracht-808': {
    brick: {slot: 'brick', measured: '#7e5546', why: "the dark red-brown brick (2025-01-20 x01-345-4)"},
    stone: {slot: 'stone', measured: '#cdc2a6', why: "the stone bands, sills, arches and copings"},
    greyBrick: {slot: 'stone', measured: '#7d7a72', why: "palette name only: the grey plinth"},
    frame: {slot: 'frame', measured: '#ece9e0', why: "the cream window frames"},
    white: {slot: 'paint', measured: '#f2f0ea', why: "the white timber oriels"},
    glass: {slot: 'glass', measured: '#343e47', why: "window glass"},
    dark: {slot: 'door', measured: '#2e2622', why: "palette name only: the dark doors and the tile-panel strokes"},
    red: {slot: 'paint', measured: '#a3322b', why: "palette name only: the red shop awning and the stork beak and legs"},
    slate: {slot: 'slate', measured: '#55595b', why: "the slate roof and the tower cap"},
    ochre: {slot: 'accent', measured: '#c9a24a', why: "palette name only: the ochre lettered tile panel"},
    bronze: {slot: 'paint', measured: '#2e3332', why: "palette name only: the dark iron balcony railing and finial"},
  },
  'vondelstraat-39': {
    brick: {slot: 'brick', measured: '#93604b', why: "the red-brown brick (2024-12-11 x01-336-0, 2021 x02-246-3)"},
    stone: {slot: 'stone', measured: '#cdb88e', why: "the buff stone bands, arches, jambs, copings, lantern posts"},
    greyBrick: {slot: 'brick', measured: '#7c675d', why: "palette name only: the duller lower-storey brick and the plinth"},
    frame: {slot: 'frame', measured: '#ece9e0', why: "the window frames"},
    glass: {slot: 'glass', measured: '#343e47', why: "window glass"},
    dark: {slot: 'paint', measured: '#2b2b2d', why: "palette name only: the pentagram and glazing bars of the star window"},
    bronze: {slot: 'door', measured: '#5a3a26', why: "palette name only: the brown wooden doors and the plaque lettering"},
    slate: {slot: 'slate', measured: '#55595b', why: "the slate roofs and lantern cores"},
    copper: {slot: 'slate', measured: '#7d8b77', why: "the green copper lantern domes"},
    blue: {slot: 'accent', measured: '#2f5f9a', why: "palette name only: the blue panes of the star window"},
    green: {slot: 'accent', measured: '#3aa3a8', why: "palette name only: the turquoise panes of the star window"},
    gold: {slot: 'accent', measured: '#e6d98f', why: "palette name only: the pale yellow pentagon of the star window"},
    ochre: {slot: 'accent', measured: '#c9a24a', why: "palette name only: the small frieze tiles"},
    concrete: {slot: 'paint', measured: '#d9d6cc', why: "palette name only: the white coping of the hall wall"},
  },
  'sweederijck': {
    sandstone: {slot: 'stone', measured: '#b4b0a7', why: 'the buff-grey banded sandstone front, pilasters and cornice (2017 aimed view #7a7363 in shade, hue 43; 2021 overcast crop #757672), authored light like the other stone fronts and a step bluer than the photo because the game light warms it ~7 deg'},
    concrete: {slot: 'stone', measured: '#c6c3ba', why: 'palette name only: the paler stone of the string courses, door surround, attic panels and sills (2021)'},
    white: {slot: 'stucco', measured: '#e6e4dc', why: 'palette name only: the white roof balustrade, oval-window frames and lantern glass (2017)'},
    frame: {slot: 'frame', measured: '#e8e6de', why: 'the white sashes and glazing bars (2021)'},
    stone: {slot: 'stone', measured: '#8e8f8b', why: 'the grey stone basement and stoop (2024 side crop #4f6462 in shade)'},
    brick: {slot: 'brick', measured: '#4a403c', why: 'the dark brown brick of the Nieuwe Spiegelstraat side (2024 crop #36392a in shade), authored lighter for the game light'},
    ochre: {slot: 'door', measured: '#6a4a2e', why: 'palette name only: the varnished wood double door (2021 #604226)'},
    bronze: {slot: 'paint', why: 'palette name only: black iron area and stoop railings, cellar bars and lanterns'},
    slate: {slot: 'slate', measured: '#55585a', why: 'the grey roof'},
    dark: {slot: 'door', why: 'palette name only: the door leaves\' dark meeting stile'},
  },
  'cafe-riche-rokin': {
    sandstone: {slot: 'stone', measured: '#b9b6ac', why: 'the light grey sandstone of the Riche front: rustication, consoles, columns, cartouches, frieze and cornice (2022 frontal crop #616767-#676c6b in shade, the 2025 dawn crop blue-cast), authored light and a step cool for the warm game light'},
    greyBrick: {slot: 'stone', measured: '#8e8b83', why: 'palette name only: the shadowed V-joints of the rustication and the sunk relief panels of the Riche (2022 #5d605c)'},
    stone: {slot: 'stone', measured: '#6f6a63', why: 'the grey granite plinth of the Riche (2022 #3e362f in shade) and the dark polished cladding of the Rokin 86-90 ground floors (2022 #4c4f53-#4e5052)'},
    concrete: {slot: 'stucco', measured: '#e2e0d8', why: 'palette name only: the white painted stone of the Riche dormer pavilion and urns (2025 #eef1f2), the oculus discs, and the white cornice, balustrade and sills of Rokin 86'},
    white: {slot: 'frame', measured: '#e4e2da', why: 'palette name only: white window frames of Rokin 86, Rokin 88-90, the Rock Inn and the Riche basement lights'},
    red: {slot: 'paint', measured: '#8e2435', why: 'palette name only: the red canvas of the markiezen and their drapes (2022 #3d121b in shade, crimson in the 2025 aimed view), not brick'},
    frame: {slot: 'frame', measured: '#5a3a30', why: 'the dark red-brown varnished window frames and lower panels of the Riche (2022 #2f2124 in shade)'},
    ochre: {slot: 'door', measured: '#5e3b26', why: 'palette name only: the varnished wooden doors'},
    glass: {slot: 'glass', why: 'window glass'},
    bronze: {slot: 'paint', why: 'palette name only: black iron balcony and window rails, shopfront members, the 1883 numerals and the lantern'},
    slate: {slot: 'slate', measured: '#4f585c', why: 'the slate mansards of the Riche and Rokin 88-90 (2022 #465257)'},
    brick: {slot: 'brick', measured: '#6a544c', why: 'the brown brick of Rokin 86 (2022 #5a483f-#493e37 overcast), authored a step lighter and bluer'},
    pink: {slot: 'stone', measured: '#aba190', why: 'palette name only: the beige natural stone of the Rokin 88-90 office, its pilasters and spandrels (2022 #7a7369-#7e7664 overcast)'},
    gold: {slot: 'paint', measured: '#c0562a', why: 'palette name only: the orange ING panel and cash machines of Rokin 86'},
    copper: {slot: 'brick', measured: '#5f4840', why: 'palette name only: the purple-brown brick of the Rock Inn office and the Riche return on the side lane (2016 crop)'},
    blue: {slot: 'stone', measured: '#b2a891', why: 'palette name only: the buff stone arcade, quoins, sills and lion of the Rock Inn office (2016 crop)'},
    green: {slot: 'bitumen', why: 'palette name only: the flat 3DBAG roofs'},
  },
  'welgelegen': {
    brick: {slot: 'brick', measured: '#5c4b44', why: 'the dark brown brick front (2021 overcast crop #453930, hue 27; one step darker after the blind judge), authored lighter for the game light and a step bluer because it warms ~7 deg'},
    slate: {slot: 'roofTile', measured: '#5c5b5b', why: 'the grey glazed pantile roof (2021 crop #504e4c): a tiled roof, not slate'},
    sandstone: {slot: 'stucco', measured: '#e4e3da', why: 'palette name only: the white painted door surround, cornice and wooden dormer (2021 #969587 in overcast shade)'},
    frame: {slot: 'frame', measured: '#e8e7df', why: 'the white sash frames and glazing bars (2021)'},
    glass: {slot: 'glass', why: 'palette name only: window glass'},
    dark: {slot: 'door', measured: '#1f2427', why: 'the black panelled double door (2021 #1a1b1c)'},
    bronze: {slot: 'paint', why: 'palette name only: black cast-iron railing, window bars, the oval grille, lanterns and the name letters'},
    concrete: {slot: 'stone', why: 'palette name only: the door step and the lantern glass'},
  },
  'weltevreden': {
    sandstone: {slot: 'stucco', measured: '#e4e5dd', why: 'palette name only: the white painted weatherboarded front, frieze, cornice and dormer front (2019 frontal #797c74 in shade, 2023 overcast #5c5c56)'},
    stone: {slot: 'stucco', measured: '#c3c4bd', why: 'palette name only: the shaded lower edges of the white weatherboards and the step'},
    slate: {slot: 'roofTile', measured: '#2e2e31', why: 'the black glazed pantile hipped roof (2019 #2a2729, 2023 #242323): a tiled roof, not slate'},
    concrete: {slot: 'slate', measured: '#8b8f90', why: 'palette name only: the grey zinc dormer cheeks, flat dormer top, gutter and downpipe (2019 #272528 in shade)'},
    frame: {slot: 'frame', measured: '#e8e8e0', why: 'the white window frames, transom and fanlight bars (2019)'},
    glass: {slot: 'glass', why: 'palette name only: window glass and roof lights'},
    dark: {slot: 'door', measured: '#1e2221', why: 'the black shutters, double door and dark dormer sashes and glazing bars (2019 #191318, #181518)'},
    bronze: {slot: 'paint', why: 'palette name only: black cast-iron railing, lamp and the name letters'},
    brick: {slot: 'brick', why: 'palette name only: the chimney'},
  },
  'koningsplein-1': {
    brick: {slot: 'brick', measured: '#9c5a4e', why: 'the red brick of the upper storeys (2022 overcast crop #60423a-#704f47 with the stone courses in it, 2025 morning-sun corner view salmon red), authored lighter than the overcast crop and a step bluer for the ~7 deg warmer game light'},
    stone: {slot: 'stone', measured: '#cdc3ad', why: 'the buff sandstone speklagen, window surrounds, consoles, cordons and cornice (2025 views, cream-buff in sun, #807450 in shade)'},
    sandstone: {slot: 'stone', measured: '#b8ad97', why: 'palette name only: the darker weathered stone of the relief fields and the tower balcony relief band'},
    concrete: {slot: 'stucco', measured: '#e8e6df', why: 'palette name only: the white-plastered frieze round the drum (register "witgepleisterd") and the white field over the side portico'},
    white: {slot: 'frame', measured: '#e8e6df', why: 'palette name only: the white dormer window frame'},
    red: {slot: 'paint', measured: '#7e3e3a', why: 'the red-painted stencil friezes and the tower frieze behind the gold VERZEKERINGSBANK letters (register; 2025 corner view)'},
    gold: {slot: 'paint', measured: '#d2b25a', why: 'gilded letters and the gold tile roundels in the blue frieze'},
    blue: {slot: 'paint', measured: '#8fb0c4', why: 'the light-blue painted frieze under the cornice (register "lichtblauw geschilderd fries")'},
    pink: {slot: 'stone', measured: '#6d6a7d', why: 'palette name only: the granito mosaic tableaux of the 1929-30 shop front, blue-violet speckle averaged'},
    slate: {slot: 'slate', measured: '#5b6166', why: 'the slate hip roof and the shingle-and-zinc dome'},
    copper: {slot: 'slate', measured: '#4f5c64', why: 'palette name only: the strip of window glass in the Koningsplein roof slope (register), tagged as roof cladding: it is a roof plane of the 3DBAG shell, not a window in a wall'},
    glass: {slot: 'glass', why: 'window glass'},
    frame: {slot: 'frame', measured: '#4a3a30', why: 'dark brown varnished sashes and glazing bars (2025 views)'},
    ochre: {slot: 'door', measured: '#7a4e30', why: 'palette name only: the wooden corner and side doors'},
    bronze: {slot: 'paint', why: 'palette name only: black Swedish granite of the shop front, black iron balcony railings, the lantern and the dome ribs'},
  },
  'sofitel-the-grand-1926': {
    brick: {slot: 'brick', measured: '#64534d', why: 'the dark purple-brown Amsterdam School brick (2021 overcast frontal crops #5a4a3f-#5a4b44, w12 #55463e), authored a step lighter and bluer for the game light'},
    stone: {slot: 'stone', measured: '#8d8a82', why: 'the grey granite base storey, bands, string courses, sills and the stair-window frame (2021 #6e6a61 overcast, #625b52 w12)'},
    sandstone: {slot: 'stone', why: 'palette name only: the carved pier figures, a shade lighter than the granite so they read'},
    dark: {slot: 'frame', measured: '#4a3426', why: 'palette name only: the dark-stained wood window frames of the base storey (2021 #2f231a-#2c2920 in shade)'},
    glass: {slot: 'glass', why: 'window glass'},
    frame: {slot: 'frame', measured: '#e6e4da', why: 'the white window frames and glazing bars (2021)'},
    greyBrick: {slot: 'brick', why: 'palette name only: the dark recessed brick headers over the attic windows (2021)'},
    slate: {slot: 'roofTile', measured: '#4c5150', why: 'the dark grey-green glazed roof tiles (2021 #5a5858 overcast)'},
    concrete: {slot: 'paint', why: 'palette name only: the white boarding of the dormer fronts (2021)'},
    copper: {slot: 'glass', why: 'palette name only: the leaded stair-window lights, greyer than clear glass (2021 w06)'},
  },
  'sphinx-hotel': {
    brick: {slot: 'brick', measured: '#7d5a56', why: 'the red brick of the west house between its white bands (2025 frontal crop, overcast, #836655-#856858), authored a step bluer for the game light'},
    greyBrick: {slot: 'brick', measured: '#554d4b', why: 'palette name only: the dark brown brick of the east house (2025 #585a54-#5b5e5a overcast, 2019 #5c5c58), authored a step warmer-brown so it reads as brick, not paint'},
    white: {slot: 'stucco', measured: '#e2e0d8', why: 'palette name only: the white keystones, jamb blocks, bands, sills and door aedicules (2025)'},
    concrete: {slot: 'stucco', measured: '#d9d6cc', why: 'palette name only: the white entablature of the east house, the gable coping and the eaves band (2025), a shade darker so the cornice reads against the bands'},
    stone: {slot: 'stone', measured: '#8f8c86', why: 'the grey stone plinth of the west house (2025)'},
    dark: {slot: 'door', why: 'palette name only: the black basement of the east house and its dark front door (2025 #3a4749)'},
    glass: {slot: 'glass', why: 'window glass'},
    frame: {slot: 'frame', measured: '#e4e2da', why: 'the white sashes and transoms (2025)'},
    bronze: {slot: 'paint', why: 'palette name only: black balcony railings, basement bars, sign brackets and the gable finial'},
    slate: {slot: 'slate', measured: '#55585b', why: 'the grey roofs'},
    red: {slot: 'paint', why: 'palette name only: the red canvas awning over the hotel door (2025)'},
    blue: {slot: 'paint', why: 'palette name only: the blue border and letters of the HOTEL blade sign (2025)'},
  },
  'uva-binnengasthuisstraat-9': {
    brick: {slot: 'brick', measured: '#827260', why: 'the brown-yellow brick of the front, between the rectified crop (w01-0 2022, shaded median #736454) and the sunlit 2022 sheet view (~#a08c74); #706356 drew too dark beside the photo on the review sheet'},
    white: {slot: 'frame', measured: '#dcd8c6', why: 'palette name only: the cream painted window frames, mullions and transoms (w01-0 2022), not stone'},
    frame: {slot: 'frame', measured: '#2f3d35', why: 'the dark green sash bars (w01-0 2022, zoomed)'},
    stone: {slot: 'stone', measured: '#8c8a82', why: 'the grey stone sills, stacked blocks, crosses, string course, eave moulding and plinth (w01-0 #746e61 overcast)'},
    sandstone: {slot: 'stone', measured: '#9a8f7e', why: 'palette name only: the weathered stone figure and its panel in the raised attic (w01-0 #7d6d60 overcast)'},
    slate: {slot: 'slate', measured: '#5e5853', why: 'palette name only: the brown-grey tile roof and the dormer caps (w01-0 #67645f), not slate'},
    concrete: {slot: 'slate', measured: '#5e5853', why: 'palette name only: the tile-hung dormer bodies, not concrete'},
    copper: {slot: 'door', measured: '#8a5a32', why: 'palette name only: the varnished timber double door of the west entrance (w02-270 2016), not metal'},
    dark: {slot: 'door', why: 'the meeting rail of the west doors'},
  },
  'klapmutsenveem-30': {
    brick: {slot: 'brick', measured: '#584a45', why: 'the brown brick (OKLab: 2016 crop w01-196 #4b3d38 in shade to #6a5c56 lit, L 0.37-0.49 C 0.02 h 41-44; the 2016 aimed view #655a53-#685a52); the city look drew #514240 as #6b5755, too mauve (lane hand-blocks-e-20261123)'},
  },
  'tweede-hugo-de-grootstraat-43': {
    sandstone: {slot: 'stucco', measured: '#b7b2a7', why: 'palette name only: the pale blinds drawn behind the glazed storey (w01-114 2019 #847f76 overcast; 2022 and 2025 curtains), not sandstone (lane hand-blocks-e-20261123)'},
  },
  // Lane blocks-zuid-hoven-20261206: the Harmoniehof blocks (Van Epen and Lippits, 1920-23). Warm red-brown brick read from the
  // 2025 court crops (brick and mortar together); white eaves and frames need a stucco/frame slot or the city look greys them.
  'harmoniehof-noord': {
    brick: {slot: 'brick', measured: '#8e766c', why: 'the red-brown brick with pale mortar (2025 court crop #a79389 sunlit, #74726f in the eaves shade): a muted mid brown; #806a62 read too dark on the camera-matched sheet'},
    greyBrick: {slot: 'brick', measured: '#5e4c45', why: 'palette name only: the dark brick plinth (trasraam) and stoops (register: hoog trasraam in donkere baksteen)'},
    stone: {slot: 'stucco', measured: '#e6e3da', why: 'palette name only: the white eaves soffit, flower shelves, door surrounds and chimney caps (solids, not openings)'},
    frame: {slot: 'frame', measured: '#ebe9e2', why: 'the white window frames and mullions'},
    red: {slot: 'roofTile', measured: '#9c4f3a', why: 'palette name only: the red pantiled hipped roof (register: rode pannen)'},
    slate: {slot: 'paint', measured: '#7d8285', why: 'palette name only: the grey zinc gutter, hoist hoods and tiled sills'},
    dark: {slot: 'paint', why: 'palette name only: the black panelled doors'},
    glass: {slot: 'glass', why: 'window glass'},
  },
  'harmoniehof-zuid': {
    brick: {slot: 'brick', measured: '#8e766c', why: 'the red-brown brick with pale mortar (2025 court crop #a79389 sunlit, #74726f in the eaves shade): a muted mid brown; #806a62 read too dark on the camera-matched sheet'},
    greyBrick: {slot: 'brick', measured: '#5e4c45', why: 'palette name only: the dark brick plinth (trasraam) and stoops (register: hoog trasraam in donkere baksteen)'},
    stone: {slot: 'stucco', measured: '#e6e3da', why: 'palette name only: the white eaves soffit, flower shelves, door surrounds and chimney caps (solids, not openings)'},
    frame: {slot: 'frame', measured: '#ebe9e2', why: 'the white window frames and mullions'},
    red: {slot: 'roofTile', measured: '#9c4f3a', why: 'palette name only: the red pantiled hipped roof (register: rode pannen)'},
    slate: {slot: 'paint', measured: '#7d8285', why: 'palette name only: the grey zinc gutter, hoist hoods and tiled sills'},
    dark: {slot: 'paint', why: 'palette name only: the black panelled doors'},
    glass: {slot: 'glass', why: 'window glass'},
  },
  // Lane blocks-zuid-hoven2-20261206: the flat-roofed Harmoniehof blocks. Brick read as medians of the 2025 rectified crops
  // (brick and mortar together, mostly in shade), drawn a little warmer and lighter as the camera-matched sheets asked.
  // Lane blocks-epen-diamant-20261206: Van Epen's Diamantbuurt blocks. Without tags the city look mapped the palette brick
  // into its own range and the walls read grey-beige in game.
  'diamantbuurt-amsteldijk': {
    brick: {slot: 'brick', measured: '#7b5d4e', why: 'the brown brick (2025-07-14 crops: medians #736e67-#81827e in overcast light with a cyan cast); #887b72 read light tan (#787069) in the ?engine=own oblique, so browner and darker (lane gap-colours-20261207)'},
    greyBrick: {slot: 'brick', measured: '#5a4740', why: 'palette name only: the dark-brick porches, plinth and corner piers'},
    stone: {slot: 'stucco', measured: '#e2d6b0', why: 'palette name only: the cream stair-light feet and door heads (solids)'},
    frame: {slot: 'frame', measured: '#e2d6b0', why: 'the cream window frames, hexagon surrounds and stair-light frames'},
    red: {slot: 'roofTile', measured: '#8a4a3a', why: 'palette name only: the red-brown pantiled mansard slopes (2025 crops, in shade)'},
    slate: {slot: 'bitumen', measured: '#424241', why: 'palette name only: the flat bitumen decks behind the slopes and the zinc coping; #5f605e read as broad bright-grey slabs from above in game, so darkened (lane gap-colours-20261207)'},
    green: {slot: 'door', measured: '#2b4a45', why: 'the dark green front doors'},
    copper: {slot: 'paint', measured: '#7a3a2c', why: 'palette name only: the rust-red hoist beams'},
    dark: {slot: 'paint', why: 'palette name only: the dark infill of the hexagon lights and the drum lights'},
    glass: {slot: 'glass', why: 'window glass'},
  },
  'diamantbuurt-smaragdstraat': {
    brick: {slot: 'brick', measured: '#7b5d4e', why: 'the brown brick (2025-07-14 crops: medians #736e67-#81827e in overcast light with a cyan cast); #887b72 read light tan (#787069) in the ?engine=own oblique, so browner and darker (lane gap-colours-20261207)'},
    greyBrick: {slot: 'brick', measured: '#5a4740', why: 'palette name only: the dark-brick porches, plinth and corner piers'},
    stone: {slot: 'stucco', measured: '#e2d6b0', why: 'palette name only: the cream stair-light feet and door heads (solids)'},
    frame: {slot: 'frame', measured: '#e2d6b0', why: 'the cream window frames, hexagon surrounds and stair-light frames'},
    red: {slot: 'roofTile', measured: '#8a4a3a', why: 'palette name only: the red-brown pantiled mansard slopes (2025 crops, in shade)'},
    slate: {slot: 'bitumen', measured: '#424241', why: 'palette name only: the flat bitumen decks behind the slopes and the zinc coping; #5f605e read as broad bright-grey slabs from above in game, so darkened (lane gap-colours-20261207)'},
    green: {slot: 'door', measured: '#2b4a45', why: 'the dark green front doors'},
    copper: {slot: 'paint', measured: '#7a3a2c', why: 'palette name only: the rust-red hoist beams'},
    dark: {slot: 'paint', why: 'palette name only: the dark infill of the hexagon lights and the drum lights'},
    glass: {slot: 'glass', why: 'window glass'},
  },
  'diamantbuurt-granaatstraat': {
    brick: {slot: 'brick', measured: '#7b5d4e', why: 'the brown brick (2025-07-14 crops: medians #736e67-#81827e in overcast light with a cyan cast); #887b72 read light tan (#787069) in the ?engine=own oblique, so browner and darker (lane gap-colours-20261207)'},
    greyBrick: {slot: 'brick', measured: '#5a4740', why: 'palette name only: the dark-brick porches, plinth and corner piers'},
    stone: {slot: 'stucco', measured: '#e2d6b0', why: 'palette name only: the cream stair-light feet and door heads (solids)'},
    frame: {slot: 'frame', measured: '#e2d6b0', why: 'the cream window frames, hexagon surrounds and stair-light frames'},
    red: {slot: 'roofTile', measured: '#8a4a3a', why: 'palette name only: the red-brown pantiled mansard slopes (2025 crops, in shade)'},
    slate: {slot: 'bitumen', measured: '#424241', why: 'palette name only: the flat bitumen decks behind the slopes and the zinc coping; #5f605e read as broad bright-grey slabs from above in game, so darkened (lane gap-colours-20261207)'},
    green: {slot: 'door', measured: '#2b4a45', why: 'the dark green front doors'},
    copper: {slot: 'paint', measured: '#7a3a2c', why: 'palette name only: the rust-red hoist beams'},
    dark: {slot: 'paint', why: 'palette name only: the dark infill of the hexagon lights and the drum lights'},
    glass: {slot: 'glass', why: 'window glass'},
  },
  'diamantbuurt-israelskade': {
    brick: {slot: 'brick', measured: '#7b5d4e', why: 'the brown brick (2025-07-14 crops: medians #736e67-#81827e in overcast light with a cyan cast); #887b72 read light tan (#787069) in the ?engine=own oblique, so browner and darker (lane gap-colours-20261207)'},
    greyBrick: {slot: 'brick', measured: '#5a4740', why: 'palette name only: the dark-brick porches, plinth and corner piers'},
    stone: {slot: 'stucco', measured: '#e2d6b0', why: 'palette name only: the cream stair-light feet and door heads (solids)'},
    frame: {slot: 'frame', measured: '#e2d6b0', why: 'the cream window frames, hexagon surrounds and stair-light frames'},
    red: {slot: 'roofTile', measured: '#8a4a3a', why: 'palette name only: the red-brown pantiled mansard slopes (2025 crops, in shade)'},
    slate: {slot: 'bitumen', measured: '#424241', why: 'palette name only: the flat bitumen decks behind the slopes and the zinc coping; #5f605e read as broad bright-grey slabs from above in game, so darkened (lane gap-colours-20261207)'},
    green: {slot: 'door', measured: '#2b4a45', why: 'the dark green front doors'},
    copper: {slot: 'paint', measured: '#7a3a2c', why: 'palette name only: the rust-red hoist beams'},
    dark: {slot: 'paint', why: 'palette name only: the dark infill of the hexagon lights and the drum lights'},
    glass: {slot: 'glass', why: 'window glass'},
  },
  'harmoniehof-west': {
    brick: {slot: 'brick', measured: '#7d6a60', why: 'the brown brick (hw2 w01-326 2025 crop medians #736c67-#7b726c, the court crop hw0 warmer)'},
    greyBrick: {slot: 'brick', measured: '#4f433e', why: 'palette name only: the low dark plinth (register: laag trasraam in donkere baksteen) and steps'},
    stone: {slot: 'stucco', measured: '#e6e3da', why: 'palette name only: white door surrounds, tower soffits and rings, ornament surrounds (solids, not openings)'},
    frame: {slot: 'frame', measured: '#ebe9e2', why: 'the white window frames and mullions'},
    slate: {slot: 'paint', measured: '#6f7376', why: 'palette name only: the grey roof coping, sills, hoist beams and the flat roofs'},
    dark: {slot: 'paint', why: 'palette name only: the black doors and basement window frames'},
    glass: {slot: 'glass', why: 'window glass'},
  },
  'harmoniehof-coenen': {
    brick: {slot: 'brick', measured: '#8a5a48', why: 'the orange-red brick of the red block (hc1 w01-234 2025 medians #604e48-#645553 in shade)'},
    greyBrick: {slot: 'brick', measured: '#4a403c', why: 'palette name only: the dark plinth'},
    red: {slot: 'brick', measured: '#6e4a3e', why: 'the canted stair towers: a darker red-brown brick than the walls, not near-black (integrator review of hc0 w01-56: tower #50453c in shade beside wall #937b6a lit)'},
    stone: {slot: 'stucco', measured: '#e6e3da', why: 'palette name only: white door surrounds, tower soffits and rings, ornament surrounds (solids, not openings)'},
    frame: {slot: 'frame', measured: '#ebe9e2', why: 'the white window frames and mullions'},
    slate: {slot: 'paint', measured: '#6f7376', why: 'palette name only: the grey roof coping, sills, hoist beams and the flat roofs'},
    dark: {slot: 'paint', why: 'palette name only: the black doors and basement window frames'},
    glass: {slot: 'glass', why: 'window glass'},
  },
  'harmoniehof-staal': {
    brick: {slot: 'brick', measured: '#8e877a', why: 'the light brown brick of the storeys (hs0 w01-326 2025 medians #8a9498-#8d8c82 in shade, #9ca19b sunlit on the tower; hs1 sunlit buff)'},
    greyBrick: {slot: 'brick', measured: '#6a625c', why: 'palette name only: the dark ground-storey brick (hs0 w01-326 rectified, below the ground-window sills #575353-#665e58 against #7b7669-#7e786a above, about 0.8 of the storey brick; register: beganegronds donker gekleurd)'},
    stone: {slot: 'stucco', measured: '#e6e3da', why: 'palette name only: white door surrounds, tower soffits and rings, ornament surrounds (solids, not openings)'},
    frame: {slot: 'frame', measured: '#ebe9e2', why: 'the white window frames and mullions'},
    slate: {slot: 'paint', measured: '#6f7376', why: 'palette name only: the grey roof coping, sills, hoist beams and the flat roofs'},
    dark: {slot: 'paint', why: 'palette name only: the black doors and basement window frames'},
    red: {slot: 'door', measured: '#7e4630', why: 'the red-brown tower doors (2024-11-06 panorama b_20241106_1111_Track24_Sphere_00208, lane gap-hoofdweg-20261208)'},
    glass: {slot: 'glass', why: 'window glass'},
  },
  // Lane blocks-coop-outer-20261206: the block round the Coöperatiehof (Kramer, 527804), split by front.
  'cooperatiehof-noord': {
    brick: {slot: 'brick', measured: '#82706a', why: 'the brown brick (2025 crops: north #7b8a93 in shade, west #8f9297, desaturated): a dull brown at their lightness, a shade lighter than the court houses'},
    greyBrick: {slot: 'brick', measured: '#5a4c47', why: 'palette name only: dark brick'},
    stone: {slot: 'stucco', measured: '#e8e5dc', why: 'the white plastered attic, shop fascia, plaster piers, cornices, stair oriels and door surrounds (north w01-347 attic #d5f6f4 overexposed)'},
    frame: {slot: 'frame', measured: '#ebe9e2', why: 'the white window frames and mullions'},
    red: {slot: 'roofTile', measured: '#96483a', why: 'palette name only'},
    slate: {slot: 'paint', measured: '#6f7376', why: 'the grey flat roofs and the stair-oriel slats'},
    dark: {slot: 'paint', measured: '#1f2a28', why: 'the dark green doors and stair porches (co0 w01-197 doors #243844 in shade)'},
    glass: {slot: 'glass', why: 'window glass'},
  },
  'cooperatiehof-west': {
    brick: {slot: 'brick', measured: '#82706a', why: 'the brown brick (2025 crops: north #7b8a93 in shade, west #8f9297, desaturated): a dull brown at their lightness, a shade lighter than the court houses'},
    greyBrick: {slot: 'brick', measured: '#5a4c47', why: 'palette name only: dark brick'},
    stone: {slot: 'stucco', measured: '#e8e5dc', why: 'the white plastered attic, shop fascia, plaster piers, cornices, stair oriels and door surrounds (north w01-347 attic #d5f6f4 overexposed)'},
    frame: {slot: 'frame', measured: '#ebe9e2', why: 'the white window frames and mullions'},
    red: {slot: 'roofTile', measured: '#96483a', why: 'palette name only'},
    slate: {slot: 'paint', measured: '#6f7376', why: 'the grey flat roofs and the stair-oriel slats'},
    dark: {slot: 'paint', measured: '#1f2a28', why: 'the dark green doors and stair porches (co0 w01-197 doors #243844 in shade)'},
    glass: {slot: 'glass', why: 'window glass'},
  },
  'cooperatiehof-oost': {
    brick: {slot: 'brick', measured: '#82706a', why: 'the brown brick (2025 crops: north #7b8a93 in shade, west #8f9297, desaturated): a dull brown at their lightness, a shade lighter than the court houses'},
    greyBrick: {slot: 'brick', measured: '#5a4c47', why: 'palette name only: dark brick'},
    stone: {slot: 'stucco', measured: '#e8e5dc', why: 'the white plastered attic, shop fascia, plaster piers, cornices, stair oriels and door surrounds (north w01-347 attic #d5f6f4 overexposed)'},
    frame: {slot: 'frame', measured: '#ebe9e2', why: 'the white window frames and mullions'},
    red: {slot: 'roofTile', measured: '#96483a', why: 'palette name only'},
    slate: {slot: 'paint', measured: '#6f7376', why: 'the grey flat roofs and the stair-oriel slats'},
    dark: {slot: 'paint', measured: '#1f2a28', why: 'the dark green doors and stair porches (co0 w01-197 doors #243844 in shade)'},
    glass: {slot: 'glass', why: 'window glass'},
  },
  // Lane blocks-zuid-hoven3-20261206: the Coöperatiehof houses (Kramer). The 2025 recording crops of the court are desaturated
  // and in tree shade (brick #686e70-#7d837f neutral); drawn as a dull brown brick in the Harmoniehof family, a little darker.
  'cooperatiehof': {
    brick: {slot: 'brick', measured: '#7a6a64', why: 'the brown brick (co19 2025 crops #686e70-#7d837f desaturated, in shade): a dull brown at their lightness'},
    greyBrick: {slot: 'brick', measured: '#5a4c47', why: 'palette name only: the low dark brick plinth'},
    stone: {slot: 'stucco', measured: '#e8e5dc', why: 'palette name only: the white plastered eaves band, boarded gutter, door surrounds and chimney caps (solids, not openings)'},
    frame: {slot: 'frame', measured: '#ebe9e2', why: 'the white window frames and mullions'},
    red: {slot: 'roofTile', measured: '#765046', why: 'palette name only: the red tiled saddle roofs (register 527805: helrode pannen; co19 w02/w03 roofs read dark red-brown in shade, w03-348 #595857 under the cast; #a04a36 read too orange on the camera-matched sheet, #96483a bright red in the ?engine=own frame, so a darker brown-red, lane gap-colours-20261207)'},
    slate: {slot: 'paint', measured: '#6f7376', why: 'palette name only: grey zinc'},
    dark: {slot: 'paint', measured: '#1f2a28', why: 'the dark green-black doors (co19 w04-w13)'},
    glass: {slot: 'glass', why: 'window glass'},
  },
  // Lane big-r3-20261206: the Burgerziekenhuis (Linnaeusstraat 89). The 2025 recording crops are desaturated (brick reads
  // #706d67-#77746f neutral, 2025-06 and 2024-09); the 2022 TMX crop of the south-west front reads #453434 warm in shade. Drawn
  // between: a dull brown brick. Awnings are paint (cover parts: they hide window heads on purpose, as in the photos).
  'burgerziekenhuis': {
    brick: {slot: 'brick', measured: '#715d56', why: 'the dark brown brick (2025 crops #706d67-#77746f desaturated, 2022 TMX7316010203-002582 #453434 shade, warm): a dull brown between them'},
    sandstone: {slot: 'stone', measured: '#cdbf9f', why: 'palette name only: the cream sandstone courses, voussoirs and pediments (2025 front crops, about 1.7 x the brick)'},
    white: {slot: 'stucco', measured: '#e6e2d8', why: 'palette name only: the white painted cornice, consoles, dormer surrounds, porch columns and entablature'},
    ochre: {slot: 'stucco', measured: '#e3dfd5', why: 'palette name only: the white painted timber bodies, sills and pediments of the dormers, the clock aedicule and the porch pedestals and urns (solids, not openings)'},
    frame: {slot: 'frame', measured: '#e8e6df', why: 'the white window frames and mullions'},
    stone: {slot: 'stone', measured: '#77746e', why: 'the grey natural-stone plinth, balcony slabs and column bases'},
    slate: {slot: 'roofTile', measured: '#4d4f52', why: 'palette name only: the dark grey glazed tiles of the mansard (all front crops) and the dormer spires'},
    concrete: {slot: 'bitumen', measured: '#6f6f6b', why: 'palette name only: the flat roof tops behind the mansard'},
    red: {slot: 'paint', measured: '#b0665a', why: 'palette name only: the red stripes of the awnings (2022 TMX crop, the 2025 crops paler)'},
    pink: {slot: 'paint', measured: '#e8dccb', why: 'palette name only: the cream stripes of the awnings'},
    dark: {slot: 'paint', why: 'palette name only: the clock ring and the porch lettering'},
    bronze: {slot: 'paint', measured: '#2e2d2c', why: 'palette name only: the black wrought-iron railings of the balconies and the porch terrace (cover parts in front of the windows, not openings)'},
    glass: {slot: 'glass', why: 'window glass'},
  },
  // Lane big-r3-20261206: IJdock's Openbaar Ministerie. Pale panel cladding: without a measured tint the city look pulls these
  // names into its stone/brick ranges. Tones from the rectified crops (artifacts/tall/openbaar-ministerie-ijdok, 20 px/m), wall-only
  // row medians, scaled so the top grey band of the overcast 2020 north-east crop (#959594) meets the court's light panels next door.
  'openbaar-ministerie-ijdok': {
    stone: {slot: 'stucco', measured: '#cdd0cf', why: 'palette name only: the light grey tiled panel bands (NE crop 2020 #959594 top band, SE crop 2021 #bbc2c8), smooth panels, not stone'},
    sandstone: {slot: 'stucco', measured: '#bdb3a6', why: 'palette name only: the beige panel bands (NE crop #878078-#857f76 against #959594 grey; SE crop #aeaaa5), not sandstone'},
    white: {slot: 'stucco', measured: '#d6d9d6', why: 'palette name only: the white tiles of the quay storeys and the white shingles of the north front (NE #8c8e8c, N #6e6e6d overcast; SE 2021 #b9c0bb)'},
    concrete: {slot: 'stucco', measured: '#b7bec2', why: 'palette name only: the silver studded metal of the street front (2025 sunlit wall rows #829ea8 with sky in the studs; the 2024 crop blown white), a cool light silver'},
    dark: {slot: 'stone', measured: '#454343', why: 'palette name only: the basalt quay wall under the water fronts (NE crop #312f2f-#302e2e overcast); also the dark backs of the corner voids'},
    slate: {slot: 'bitumen', measured: '#8e908c', why: 'palette name only: the flat gravel roof, as the court next door'},
    glass: {slot: 'glass', why: 'window glass'},
    frame: {slot: 'frame', measured: '#3b3f42', why: 'the dark grey window frames and mullions (all crops)'},
  },
  // Lane big-r4-20261206: IJdock housing (IJdok 51-181). Rectified crops in artifacts/tall/ijdock-wonen (20 px/m); the 2020 water-front
  // crops share the Openbaar Ministerie's pano session (TMX7316010203-001587, overcast), scaled by the same x1.38.
  'ijdock-wonen': {
    greyBrick: {slot: 'brick', measured: '#5b665e', why: 'the dark grey-green brick, near slate (re-measured on the camera-matched sheet wall-236-55m: photo wall median #435257 in sky-lit shade; shaded street crops 2025 #3e4847-#415355, 2020 overcast NNE #676152, 2017 #7f8674; the earlier #8e9584 rendered light khaki). Measured brick skips the city clamp: cityMeasuredWallTint keeps it grey-green'},
    bronze: {slot: 'paint', measured: '#4a4846', why: 'palette name only: the dark grey-brown perforated-metal balcony screens and sliding shutters (shaded 2025 crops: boxes #37434a-#3b474f against shaded brick #3e4847, i.e. the brick value, a touch browner in the 2024 sun), not chocolate'},
    white: {slot: 'stucco', measured: '#aaa49a', why: 'palette name only: the light concrete floor bands and piers of the water front (2020 #716d66-#736e65 overcast x1.38 = #9c968d, lifted a step: the camera-matched render read them darker than the photo)'},
    blue: {slot: 'glass', measured: '#8a9396', why: 'palette name only: the light reflective ribbon glass of the water front, nearly the bands tone in the photo (2020 #5c5e5f-#686c6e overcast x1.38)'},
    slate: {slot: 'slate', measured: '#4f524f', why: 'the dark grey steep gable flanks (street 2025 crop)'},
    concrete: {slot: 'bitumen', measured: '#8e908c', why: 'palette name only: the flat gravel roofs, as the Openbaar Ministerie next door'},
    glass: {slot: 'glass', why: 'window glass'},
    frame: {slot: 'frame', measured: '#3b3f42', why: 'the dark grey window frames (all crops)'},
  },
  // Lane big-centre-east-20261206b: Oosterdokseiland housing block (pand 0363100012237413). Crops in artifacts/tall/oosterdokseiland-wonen
  // (20 px/m) and artifacts/landmark-briefs/pand-0363100012237413; the 2021 water-front captures are at dusk, the 2017 ones overcast.
  'oosterdokseiland-wonen': {
    greyBrick: {slot: 'brick', measured: '#464c51', why: 'the dark blue-grey brick of the west and water fronts (2017 overcast w04 #313331-#404341, 2025 west in shade #454748, blue-grey in the sunlit 2025 crops); set a step cooler than the crops: at #4b4c49 the camera-matched sheet drew it warm brown next to the photo'},
    sandstone: {slot: 'stucco', measured: '#9c978b', why: 'palette name only: the beige panels under the windows of the brick fronts (2017 w04 #575955 against brick #404341, the same lift)'},
    white: {slot: 'stucco', measured: '#adb0ae', why: 'palette name only: the pale grey balcony block and its slab balconies on the water (2021 w06 pale against the brick; the 2025 sheet photo reads near white-grey); cool, as the sheet drew #aeaba2 beige'},
    stone: {slot: 'stucco', measured: '#8d8f8b', why: 'palette name only: the light grey precast concrete grid of the east front (2022 overcast crop #71726c lifted)'},
    dark: {slot: 'paint', measured: '#2c2e30', why: 'palette name only: the thin dark balcony posts of the balcony block'},
    blue: {slot: 'paint', measured: '#1f8ccc', why: 'palette name only: the Albert Heijn sign letters (2025 crop)'},
    concrete: {slot: 'bitumen', measured: '#8e908c', why: 'palette name only: the flat roofs and the courtyard deck'},
    glass: {slot: 'glass', why: 'window and shop glass'},
    frame: {slot: 'frame', measured: '#3b3f42', why: 'the dark grey window frames and shop mullions (all crops)'},
  },
  // Lane big-centre-east-20261206b: housing tower, John Blankensteinstraat 1-29 (Zeeburgereiland). Crops in artifacts/tall/john-blankenstein (20 px/m).
  'john-blankenstein-toren': {
    brick: {slot: 'brick', measured: '#4a4b4a', why: 'the dark grey brick of the north-east and north-west fronts and the low wing (2025 rectified crops, warm-pixel medians #3f473f-#454a43 against the sky, lifted a step; #4f4c47 drew brown on the camera-matched sheet)'},
    stone: {slot: 'brick', measured: '#d8dcde', why: 'palette name only (cooled and lifted until the sunlit camera-matched sheet matched the photo; #a7a7a2 drew mid brown-grey): the pale grey brick of the tower\'s south-east and south-west fronts (2025 sunlit SE crop, sheet wall-131-35m: sky-cast medians #bdcfd4-#c6d7db, neutralised; #a7a7a2 read mid grey-brown on the sheet)'},
    concrete: {slot: 'stucco', measured: '#d6d9da', why: 'palette name only (cooled and lifted against the sheet): the pale concrete balcony slabs, and the light railings of the south-front balconies (2025 SE crop; white and dark read as window parts in the openings gate)'},
    bronze: {slot: 'paint', measured: '#2a2b2c', why: 'palette name only: the dark steel bar railings (not dark: the openings gate reads dark as window parts)'},
    slate: {slot: 'bitumen', measured: '#8e908c', why: 'palette name only: the flat roofs'},
    glass: {slot: 'glass', why: 'window glass'},
    frame: {slot: 'frame', measured: '#3b3f42', why: 'the dark window frames'},
  },
  // Lane big-centre-east-20261206b: Weesperstraat 284-386 (1992 precast slab). Crops in artifacts/tall/weesperstraat (20 px/m).
  'weesperstraat-284': {
    stone: {slot: 'stucco', measured: '#dde1e3', why: 'palette name only (cooled and lifted until the sunlit sheet matched the photo): the pale grey-white precast concrete of the slab (2024-12 and 2025-06 street-front crops read #d3f9f9 to blown white; #b8b7b0 drew mid grey on sheet wall-73-21m)'},
    brick: {slot: 'brick', measured: '#8a5a48', why: 'the red-brown brick of the north wing (2025 north-west crop, sunlit)'},
    slate: {slot: 'bitumen', measured: '#8e908c', why: 'palette name only: the flat roofs'},
    glass: {slot: 'glass', why: 'window glass'},
    frame: {slot: 'frame', measured: '#3b3f42', why: 'the dark window frames and the stair-slot louvres'},
  },
  // Lane big-r4-20261206: Volewijkshof (Noord, 2016). Crops in artifacts/landmark-briefs/volewijkshof (landmark-brief.ts).
  volewijkshof: {
    brick: {slot: 'brick', measured: '#6a4f49', why: 'the dark red-brown brick (2024 overcast crops w01/w02 warm-pixel medians #6c635e-#676360, low saturation; 2025 sunlit panoramas read it red-brown, the tower in shade #4b3035)'},
    dark: {slot: 'paint', measured: '#26282a', why: 'palette name only: the black loggia railings, the shadowed loggia recesses and the oval holes through the tower top'},
    concrete: {slot: 'bitumen', measured: '#8e908c', why: 'palette name only: the flat roofs and the roof car park deck'},
    slate: {slot: 'bitumen', measured: '#5d5f5c', why: 'palette name only: the sloped ramp roof on the east side'},
    glass: {slot: 'glass', why: 'window and shop glass'},
    frame: {slot: 'frame', measured: '#2e3133', why: 'the dark aluminium window frames and shop mullions (w01/w02 crops)'},
  },
  // Lane big-noord-west-20261206b: Republica, Papaverweg 40 (Buiksloterham, 2023). Crops in artifacts/landmark-briefs/republica
  // (landmark-brief.ts, 33 px/m): w01-213 the plaza front (2025-09-16, sunlit), w02-33 the street front (2025-09-16, shade).
  republica: {
    brick: {slot: 'brick', measured: '#866e66', why: 'the recycled multicolour brick of the cafe block: red-brown with pale headers (w01-213 band over the windows #867a75-#8c7e79, piers #737365-#918983, alt crop #968a80); drawn a touch warmer than the mortar-washed mean'},
    green: {slot: 'paint', measured: '#a3aa9f', why: 'palette name only (paint keeps the measured colour; the stone cell would warm it): the pale green-grey concrete frame of the Superlofts tower (the architects call it soft green; light grey-green in the 2025 thumbnails)'},
    pink: {slot: 'paint', measured: '#e2e0d9', why: 'palette name only (white is an opening material to the geometry audit): the white profiled concrete of the housing block (near-saturated white in the 2025 thumbnails)'},
    ochre: {slot: 'paint', measured: '#858582', why: 'palette name only: the weathered grey timber boards of the hotel slab (w01-213 right, boards #7f8284-#858582 between the sky reflections; w02-33 left in shade)'},
    slate: {slot: 'paint', measured: '#4a4f53', why: 'palette name only: the dark grey panels of the north strip (w02-33 right, shade), also the corten hall\'s dark gabled roofs'},
    stone: {slot: 'paint', measured: '#a9adae', why: 'palette name only: the light grey panels of the north strip\'s raised ground storey under its dark upper storeys (w02-33)'},
    copper: {slot: 'paint', measured: '#7a5038', why: 'palette name only: the corten standing panels of the workshop hall (w02-33 shaded panels #615a47-#625444, lifted a step for the sunlit side; rust brown, not copper)'},
    greyBrick: {slot: 'stone', measured: '#b9b6ae', why: 'palette name only: the light natural-stone plaza deck and the concrete plinth under the corten hall (w01-213 steps, w02-33 plinth)'},
    bronze: {slot: 'paint', measured: '#2f2d2b', why: 'palette name only (dark is an opening material to the geometry audit): the black-brown cladding of the cafe\'s set-back top storey'},
    dark: {slot: 'paint', measured: '#2f2d2b', why: 'palette name only: the black-brown frames and piers of the cafe glass storey, and the transom panels'},
    canopyGlass: {slot: 'glass', measured: '#9fb2b8', why: 'palette name only: the glass balustrades of the tower loggias'},
    concrete: {slot: 'bitumen', measured: '#8e908c', why: 'palette name only: the flat roofs (gravel and solar panels)'},
    glass: {slot: 'glass', why: 'window glass'},
    frame: {slot: 'frame', measured: '#2e3133', why: 'the dark window frames, mullions and the corten hall\'s glazing bars (w01/w02 crops)'},
  },
  // Lane big-noord-west-20261206b: the office over the A10 at Bos en Lommerplein (2004). Crops in
  // artifacts/landmark-briefs/bos-en-lommerplein-kantoor: w01-195 from the ring road (2024-12-23, low sun), w07-270 the tower (2025-06-17).
  'bos-en-lommerplein-kantoor': {
    blue: {slot: 'paint', measured: '#93b4bf', why: 'palette name only: the pale-blue steel truss (w01-195 sunlit posts #a7b7b0, shaded flanks #3f6974; the sky-blue between)'},
    stone: {slot: 'paint', measured: '#a9b4bc', why: 'palette name only: the light grey-blue metal panels of the curved slab (w01-195 overexposed #f8f3fb, w02-14 shade #527587; drawn between)'},
    greyBrick: {slot: 'brick', measured: '#3d4450', why: 'the dark blue-grey brick of the tower (w07-270 #353f4c in shade, lifted a step)'},
    concrete: {slot: 'bitumen', measured: '#8e908c', why: 'palette name only: the flat roofs'},
    glass: {slot: 'glass', why: 'window glass'},
    frame: {slot: 'frame', measured: '#6d747a', why: 'the grey aluminium ribbon-window frames (w07-270)'},
  },
  // Plan 2026-12-07 Oud-Oost: Kraaipanstraat / Schalk Burgerstraat Transvaalbuurt housing ensemble (1921).
  'transvaal-kraaipan-noord': {
    brick: {slot: 'brick', measured: '#6d4b3f', why: 'warm red-brown Transvaalbuurt brick of the walls and stepped gables (w01-324, w08-234 crops)'},
    stone: {slot: 'stucco', measured: '#e4dec9', why: 'cream painted timber overhanging eaves (overstek), 1st-floor erker horizontal boarding, and extension fascias (w01-324, w10-54, w12-234)'},
    frame: {slot: 'frame', measured: '#e4dec9', why: 'cream timber window sashes, mullions and continuous triple-door surrounds (w01-324)'},
    blue: {slot: 'door', measured: '#1d2f4d', why: 'deep navy-blue front and balcony doors inside cream frames (w01-324, w10-54, w12-234)'},
    red: {slot: 'roofTile', measured: '#8d4838', why: 'warm terracotta clay pan-tile pitched roofs (w01-324, w10-54, w12-234)'},
    slate: {slot: 'bitumen', measured: '#4f4e4c', why: 'dark gravel flat roofs on 1-storey bay terraces and ridges'},
    bronze: {slot: 'paint', measured: '#25272a', why: 'black slotted iron balcony balustrades, wall anchors and skylight frames (w08-234, w09-54; bronze palette key so openings gate knows ironwork extends past the 1-storey terrace roof edge)'},
    concrete: {slot: 'stone', measured: '#d5c7a7', why: 'buff-cream alternating dentil brick frieze headers and stepped-gable vertical slot trim (w01-324, w09-54)'},
    glass: {slot: 'glass', why: 'window and skylight glass'},
  },
  // Plan 2026-12-07 Centrum: Bloemgracht 121-129 / Bloemstraat 146-150 corner ensemble (incl. Rijksmonument 541).
  'bloemgracht-121-129': {
    brick: {slot: 'brick', measured: '#7a5a4e', why: 'warm purple-brown and brown-red Jordaan brick of Bloemstraat / Tweede Leliedwarsstraat (w02-160, w06-70, w12-159)'},
    red: {slot: 'brick', measured: '#945d4a', why: 'warm red-terracotta upper brick of the east wing (w01-69, w04-249)'},
    greyBrick: {slot: 'brick', measured: '#323538', why: 'charcoal-black painted XVIII-XIX canal brick of Bloemgracht 127 & 121 corner (w05-340, w03-69, w08-249)'},
    stone: {slot: 'stucco', measured: '#e5e3dc', why: 'cream rusticated archway portal at Bloemgracht 127, shopfront pilasters, cornices and gable bargeboards (w05-340, w01-69)'},
    sandstone: {slot: 'stucco', measured: '#868b90', why: 'smooth medium slate-grey plastered shopfront base along Bloemstraat 148-150 (w02-160)'},
    concrete: {slot: 'stucco', measured: '#b9c6d0', why: 'pale grey-blue plastered ground bay no. 146 (w09-159)'},
    frame: {slot: 'frame', measured: '#e4dfd0', why: 'cream outer window boxes, mullions and shopfront frames (w02-160, w05-340)'},
    green: {slot: 'door', measured: '#4b543b', why: 'moss-green timber carriage/warehouse doors and dark shop doors (w06-70, w05-340)'},
    bronze: {slot: 'door', measured: '#4b2d22', why: 'mahogany paneled entrance doors and interior dark glazing bars (w02-160, w01-69)'},
    ochre: {slot: 'roofTile', measured: '#854534', why: 'terracotta clay roof tiles on pitched roof slopes'},
    slate: {slot: 'bitumen', measured: '#4c4c4a', why: 'dark slate roofs of Bloemgracht 127 and flat bitumen deck caps'},
    glass: {slot: 'glass', why: 'multi-pane sash and shop window glass'},
  },
  // Plan 2026-12-07 Centrum: Bloemgracht 20-36 waterfront canal row (incl. Rijksmonument 563, C.C. van der Heide).
  'bloemgracht-20-36': {
    brick: {slot: 'brick', measured: '#6e5147', why: 'rich dark brown-purple 1882 Bloemgracht canal brick (w02-160)'},
    sandstone: {slot: 'brick', measured: '#8f857a', why: 'warm buff-sand Nieuwe Leliestraat brick rear front (w01-340)'},
    red: {slot: 'brick', measured: '#7e5344', why: 'warm red-brown brick of Nieuwe Leliestraat 93-95 (w03-340)'},
    stone: {slot: 'stucco', measured: '#ebe6d5', why: 'cream timber storefronts, cornices, keystones, sandstone corner quoins and center gable coping (w02-160)'},
    concrete: {slot: 'stucco', measured: '#a4a199', why: 'smooth limestone-grey ground base on right canal house and Nieuwe Leliestraat lintel beam (w02-160, w01-340)'},
    frame: {slot: 'frame', measured: '#e8e4d8', why: 'white timber sash window boxes and dormers (w02-160)'},
    dark: {slot: 'frame', measured: '#232629', why: 'black painted storefront framing on left Bloemgracht house (w02-160)'},
    bronze: {slot: 'door', measured: '#4a2c22', why: 'dark walnut/black painted canal entrance doors and iron wall anchors'},
    ochre: {slot: 'roofTile', measured: '#b5523b', why: 'warm orange-red clay pan tiles on front canal roof slopes (w02-160.alt)'},
    slate: {slot: 'bitumen', measured: '#4d4d4b', why: 'dark bitumen flat rear deck roofs'},
    glass: {slot: 'glass', why: 'sash and storefront glass'},
  },
  // Plan 2026-12-07 Centrum: Kloveniersburgwal 29-67 / Bethaniënstraat / Bethaniëndwarsstraat block (Rijksmonument 2992).
  'kloveniersburgwal-29-39': {
    brick: {slot: 'brick', measured: '#664d44', why: 'warm purple-brown historic canal brick along Kloveniersburgwal and Bethaniëndwarsstraat (w04-301, w10-115, w12-300)'},
    red: {slot: 'brick', measured: '#7d4c3e', why: 'warmer red-brown brickwork of Bethaniënstraat 51, twin neck-gable houses w06-197 and east wing (w01-121)'},
    greyBrick: {slot: 'brick', measured: '#2e2c2a', why: 'deep charcoal painted brick of Kloveniersburgwal canal fronts (w04-301 left, w07-300, w11-301, w03-300 right)'},
    stone: {slot: 'stucco', measured: '#e8e5dc', why: 'white sculpted sandstone neck gables, scrolled console brackets and rusticated #53 palazzo stucco (w02-21, w04-301, w06-197, w12-300)'},
    concrete: {slot: 'stucco', measured: '#8a8d8f', why: 'smooth grey souterrain plinths and lower canal bases (w04-301, w06-197, w07-300)'},
    frame: {slot: 'frame', measured: '#e5e0d1', why: 'cream and white timber sash boxes, mullions and fascia cornices'},
    dark: {slot: 'frame', measured: '#25282c', why: 'dark charcoal inner sashes and doors'},
    bronze: {slot: 'paint', measured: '#2f2724', why: 'dark mahogany/charcoal canal doors, wrought-iron balcony rails and hijsbalk hoist beams'},
    ochre: {slot: 'roofTile', measured: '#884737', why: 'terracotta clay roof tiles on sloped canal roofs'},
    slate: {slot: 'bitumen', measured: '#48494b', why: 'dark slate/bitumen flat roof decks and dormer caps'},
    glass: {slot: 'glass', why: 'multi-pane sash window glass'},
  },
  // Plan 2026-12-07 Centrum: Bloemgracht 63-87 / Tweede & Eerste Rozendwarsstraat block (Rijksmonument 519).
  'bloemgracht-63-87': {
    brick: {slot: 'brick', measured: '#6d5248', why: 'warm purple-brown historic Jordaan canal brick across Bloemgracht and side streets (w01-249, w03-341 left, w05-70)'},
    red: {slot: 'brick', measured: '#7a493c', why: 'warm terracotta-red brick of the tall spout-gable warehouse and east corner speklagen house (w03-341, w08-341)'},
    greyBrick: {slot: 'brick', measured: '#2e3133', why: 'deep charcoal painted brick of the 1628 BOX shop and dark canal facades (w03-341, w08-341, w11-159)'},
    stone: {slot: 'stucco', measured: '#ebe6d8', why: 'white painted wooden shopfront pilasters, sandstone neck/spout gable coping and speklagen bands (w03-341, w07-69, w08-341)'},
    concrete: {slot: 'stucco', measured: '#8a8d8f', why: 'smooth grey stone canal plinths and modern steel stairwell slot frame (w03-341, w04-250)'},
    frame: {slot: 'frame', measured: '#e5e0d1', why: 'cream timber sash window boxes and mullions'},
    dark: {slot: 'frame', measured: '#24272b', why: 'dark painted inner mullions, warehouse doors and glass slot framing'},
    bronze: {slot: 'paint', measured: '#7d2824', why: 'crimson painted entrance doors and crimson ground frames (w12-339, w05-70) plus hoist beams'},
    ochre: {slot: 'roofTile', measured: '#8d4838', why: 'terracotta clay roof tiles on pitched Jordaan slopes'},
    slate: {slot: 'bitumen', measured: '#4b4c4e', why: 'dark bitumen flat roofs and dormer caps'},
    glass: {slot: 'glass', why: 'sash and storefront window glass'},
  },
  // Plan 2026-12-07 Centrum: Groenburgwal 45-73 / Staalstraat corner block (Groenburgwal 49, 200162).
  'groenburgwal-45-73': {
    brick: {slot: 'brick', measured: '#654c44', why: 'brown canal brick of Groenburgwal 49, 55 and 57 (leaf-off crops w01-300, w05-299)'},
    red: {slot: 'brick', measured: '#78483c', why: 'red-brown brick of Groenburgwal 45-47 and 53 (w02-300, w01-300)'},
    greyBrick: {slot: 'brick', measured: '#292b2d', why: 'near-black brick of Groenburgwal 51 (w01-300)'},
    stone: {slot: 'stucco', measured: '#eae5d8', why: 'white entablature and pediment of #45-47, sandstone claws of #51, cream cornices of #53 and #57'},
    concrete: {slot: 'stucco', measured: '#8e969c', why: 'grey basements and stoops of #47 and #55 (w02-300, w05-299)'},
    frame: {slot: 'frame', measured: '#e8e4d8', why: 'white painted timber sash boxes and mullions'},
    dark: {slot: 'frame', measured: '#232629', why: 'black doors, fanlight and hoist beams'},
    bronze: {slot: 'paint', measured: '#7c2924', why: 'red double doors of #53 (w01-300)'},
    ochre: {slot: 'roofTile', measured: '#8a4838', why: 'clay pantile canal roofs'},
    slate: {slot: 'bitumen', measured: '#4b4d50', why: 'dark roof of #45-47 and flat rear-wing roofs'},
    glass: {slot: 'glass', why: 'sash glass'},
  },
  // Plan 2026-12-07 Centrum: Oudezijds Voorburgwal 92-160 opposite Oude Kerk (Rijksmonument 6127).
  'oudezijds-voorburgwal-92-160': {
    brick: {slot: 'brick', measured: '#634c43', why: 'warm brown brick along Oudezijds Voorburgwal and side alleys (w01-129, w02-207, w03-26)'},
    red: {slot: 'brick', measured: '#7b493c', why: 'warmer red-brown north-east canal facades (w01-129)'},
    greyBrick: {slot: 'brick', measured: '#2a2b2d', why: 'black painted bell-gable brick opposite Oude Kerk (w01-129)'},
    stone: {slot: 'stucco', measured: '#eae5d7', why: 'white timber shopfront pilasters, lintel beam and sandstone bell-gable volutes'},
    concrete: {slot: 'stucco', measured: '#8a8d8f', why: 'smooth grey plinth trim'},
    frame: {slot: 'frame', measured: '#e5e0d1', why: 'cream and white timber sash boxes'},
    dark: {slot: 'frame', measured: '#222427', why: 'dark bar ground front, smith signboard and dark window framing'},
    bronze: {slot: 'paint', measured: '#294435', why: 'classic Amsterdam dark green carriage double doors and side doors (w02-207, w01-129)'},
    ochre: {slot: 'roofTile', measured: '#8d4737', why: 'terracotta pitched roofs along De Wallen'},
    slate: {slot: 'bitumen', measured: '#48494b', why: 'dark bitumen rear roofs'},
    gold: {slot: 'stucco', measured: '#b49c6c', why: 'sandstone door portal of H1 (2024 winter panorama)'},
    glass: {slot: 'glass', why: 'sash and display window glass'},
  },
  // Plan 2026-12-07 Centrum: Herengracht 411-435 / Leidsegracht-Zuid (Rijksmonument 518489).
  'herengracht-411-435': {
    brick: {slot: 'brick', measured: '#614b43', why: 'warm brown brick along Herengracht and Johannes front (w01-223)'},
    red: {slot: 'brick', measured: '#794b3e', why: 'red-brown brickwork of 1898 Dutch-Renaissance house (w01-223)'},
    greyBrick: {slot: 'brick', measured: '#2e2e30', why: 'charcoal painted brick on corner gable and NW lane (w02-322, w06-322)'},
    stone: {slot: 'stucco', measured: '#eae4d6', why: 'white sandstone bands, classical side surrounds and souterrain trim'},
    concrete: {slot: 'stucco', measured: '#929597', why: 'sculpted grey sandstone basement arches and plinths (w01-223)'},
    frame: {slot: 'frame', measured: '#e7e2d4', why: 'white painted timber mullions and tall sashes'},
    dark: {slot: 'frame', measured: '#24272a', why: 'charcoal door leaves and basement mullions'},
    bronze: {slot: 'paint', measured: '#1e4b38', why: 'forest-green Johannes restaurant awning canopy and green doors'},
    ochre: {slot: 'roofTile', measured: '#8b4838', why: 'terracotta pitched canal roofs'},
    slate: {slot: 'bitumen', measured: '#494a4d', why: 'dark bitumen rear roof decks'},
    glass: {slot: 'glass', why: 'sash and display window glass'},
  },
  // Plan 2026-12-07 Centrum: Herengracht 491-505 Golden Bend quartet (Rijksmonument 1663).
  'herengracht-491-505': {
    brick: {slot: 'brick', measured: '#58443d', why: 'deep warm brown 17th-century Herengracht brick (#491, w03-283)'},
    red: {slot: 'brick', measured: '#77493d', why: 'red-brown brick of #501-505 (2024 panorama, before its scaffolding)'},
    stone: {slot: 'stucco', measured: '#edeae1', why: 'crisp white plastered facade (#495-497), Baroque cornices and stoep dwarf wall'},
    concrete: {slot: 'stucco', measured: '#9e9d97', why: 'sculpted grey Louis-XV sandstone ashlar facade (#499) and basement bases'},
    frame: {slot: 'frame', measured: '#e8e4d8', why: 'white painted timber multi-pane window frames'},
    dark: {slot: 'frame', measured: '#232528', why: 'dark door leaves and wrought-iron grilles'},
    bronze: {slot: 'paint', measured: '#4c3024', why: 'carved dark oak/bronze portal doors (#491)'},
    ochre: {slot: 'roofTile', measured: '#8a4838', why: 'clay roof slopes'},
    slate: {slot: 'bitumen', measured: '#48494c', why: 'dark slate/bitumen Golden Bend roofs'},
    gold: {slot: 'stucco', measured: '#bca883', why: 'sandstone forecourt parapet before #495-497'},
    pink: {slot: 'paint', measured: '#1f2124', why: 'black wrought-iron stoop railings (#491)'},
    glass: {slot: 'glass', why: 'tall multi-pane sash window glass'},
  },
  // Plan 2026-12-07 Centrum: Nieuwe Herengracht 93-143 palace row (Rijksmonument 1936).
  'nieuwe-herengracht-93-143': {
    brick: {slot: 'brick', measured: '#624b42', why: 'brown brick of the five-bay house and the erker house (chord crops 2025-06-19)'},
    red: {slot: 'brick', measured: '#7c493b', why: 'red-brown brickwork of the narrow speklagen front'},
    greyBrick: {slot: 'brick', measured: '#2d3033', why: 'charcoal painted brick of the south-west corner house'},
    pink: {slot: 'brick', measured: '#7a6150', why: 'lighter buff-brown brick of the twin crested fronts (sampled beside the five-bay house in the same crop)'},
    concrete: {slot: 'stucco', measured: '#d8d1bf', why: 'cream stucco of the carved-door house'},
    bronze: {slot: 'brick', measured: '#5a3a30', why: 'red-brown brick of the 1960s side on the Jonas Daniel Meijerplein (shade sample #4b342c)'},
    stone: {slot: 'stucco', measured: '#ece8dc', why: 'white bases, cornices, attics, crests, bands, the erker and stoops'},
    frame: {slot: 'frame', measured: '#e6e1d3', why: 'cream and white timber sash frames'},
    dark: {slot: 'door', measured: '#232528', why: 'dark panel doors'},
    green: {slot: 'paint', measured: '#2a2c2c', why: 'the wrought-iron panel under the erker'},
    ochre: {slot: 'roofTile', measured: '#8a4737', why: 'red pantile roof of the corner house'},
    copper: {slot: 'roofTile', measured: '#64676c', why: 'grey slate and glazed tile slopes behind the other fronts (PDOK orthophoto #8b8d91-#989899 lit; the palette teal read saturated on the gallery card)'},
    slate: {slot: 'bitumen', measured: '#4a4b4e', why: 'dark bitumen rear roofs'},
    glass: {slot: 'glass', why: 'sash, shop and erker glass'},
  },
  'nieuwe-herengracht-181-235': {
    brick: {slot: 'brick', measured: '#655147', why: 'warm brown Amsterdam canal brick'},
    red: {slot: 'brick', measured: '#7a4538', why: 'red-brown right erker facade brick'},
    copper: {slot: 'paint', measured: '#26282a', why: 'black iron stoop railings (chord crops 2025-06-19)'},
    greyBrick: {slot: 'brick', measured: '#2e2f30', why: 'dark charcoal brick and recessed bay panes'},
    stone: {slot: 'stucco', measured: '#d8d5cc', why: 'white claw pieces and crowns of the neck gables, cornices, attic frieze, string courses, stoops and the two white timber erkers'},
    concrete: {slot: 'stucco', measured: '#8a8985', why: 'grey stone souterrains and stoep platforms'},
    frame: {slot: 'frame', measured: '#efeee8', why: 'cream-white Amsterdam sash frames and mullions'},
    dark: {slot: 'frame', measured: '#1f2120', why: 'dark panelled entry doors and wrought-iron rails'},
    bronze: {slot: 'paint', measured: '#3f2c22', why: 'timber hoist beams'},
    ochre: {slot: 'roofTile', measured: '#8a4737', why: 'terracotta pitched canal roofs'},
    slate: {slot: 'bitumen', measured: '#48494c', why: 'slate and flat bitumen roof decks'},
    glass: {slot: 'glass', why: 'multi-pane sash windows and shop glazing'},
  },
  'kloveniersburgwal-117-143': {
    brick: {slot: 'brick', measured: '#74493c', why: 'brown-red brick of Cafe de Doelen and the Staalstraat neck-gable house (2025/2023 panoramas)'},
    red: {slot: 'paint', measured: '#7c2e2e', why: 'Cafe de Doelen burgundy awnings and the Mario Smartshop red fascia'},
    greyBrick: {slot: 'brick', measured: '#2d2f31', why: 'charcoal black-painted canal and Staalstraat brick facades'},
    stone: {slot: 'stucco', measured: '#dad8cf', why: 'white timber console cornices, bell-gable scrolls and keystones'},
    concrete: {slot: 'stucco', measured: '#898884', why: 'grey pub shopfront pilasters and stone stoeps'},
    frame: {slot: 'frame', measured: '#f0efe9', why: 'white timber window sashes and mullions'},
    dark: {slot: 'frame', measured: '#212224', why: 'dark timber street doors and pub framing'},
    bronze: {slot: 'paint', measured: '#463226', why: 'timber doors and projecting loft hoist beams'},
    ochre: {slot: 'roofTile', measured: '#8a4737', why: 'terracotta pitched canal roofs'},
    slate: {slot: 'bitumen', measured: '#46484b', why: 'dark slate mansard and flat rear roofs'},
    pink: {slot: 'paint', measured: '#1f2124', why: 'black wrought-iron balconettes (canal house D)'},
    glass: {slot: 'glass', why: 'pub shopfront glass and sash windows'},
  },
  'geldersekade-2-16': {
    brick: {slot: 'brick', measured: '#544846', why: 'purple-brown brick of the Prins Hendrikkade gables and the warehouse (rectified crops w01-321, w02-322, 2021)'},
    pink: {slot: 'brick', measured: '#615040', why: 'warmer red-brown brick of Geldersekade 14, 4 and 2 (crops w03-108, w05-108)'},
    greyBrick: {slot: 'brick', measured: '#3e3733', why: 'near-black brown brick of Geldersekade 16, 10, the Ship Chandlers and the cornice house (crops w04-109, w05-108, w01-321)'},
    red: {slot: 'paint', measured: '#8e302a', why: 'red warehouse shutters on Prins Hendrikkade'},
    stone: {slot: 'stucco', measured: '#dcd9cf', why: 'white attics, balustrades, cornices, the Ship Chandlers shop front and the white corner house'},
    concrete: {slot: 'stucco', measured: '#8d8c87', why: 'grey trellis strips of the corner house, stoops'},
    frame: {slot: 'frame', measured: '#efeee8', why: 'white sash frames and glazing bars'},
    dark: {slot: 'door', measured: '#202224', why: 'dark doors, the warehouse street doors and the frieze lettering'},
    bronze: {slot: 'paint', measured: '#473225', why: 'timber hoist beams'},
    ochre: {slot: 'roofTile', measured: '#8a4737', why: 'red pantile saddles of the spout gable and the west houses (PDOK orthophoto)'},
    copper: {slot: 'roofTile', measured: '#5f6064', why: 'grey slate and glazed tile roofs of the other houses (PDOK orthophoto)'},
    slate: {slot: 'bitumen', measured: '#47494c', why: 'dark bitumen decks behind the balustrades'},
    glass: {slot: 'glass', why: 'sash and shop glazing'},
  },
  'brouwersgracht-48-56': {
    brick: {slot: 'brick', measured: '#654b42', why: 'warm brown brick of Brouwersgracht 50 and 52 and Binnen Vissersstraat 28-30'},
    red: {slot: 'brick', measured: '#7c473b', why: 'red-brown brick of Brouwersgracht 54 and the dolphin gable house 48 (RM 759)'},
    pink: {slot: 'brick', measured: '#3e302b', why: 'near-black brown brick of the corner house Brouwersgracht 56 (RM 763), front and Binnen Wieringerstraat side'},
    greyBrick: {slot: 'brick', measured: '#2e3032', why: 'charcoal brick of the bell-gable corner house Brouwersgracht 46'},
    stone: {slot: 'stucco', measured: '#e3e0d6', why: 'white timber puis, sandstone gable claws and crowns, the rusticated ground storey of 56 on the Binnen Wieringerstraat'},
    concrete: {slot: 'stone', measured: '#8b9299', why: 'grey stone plinth of Brouwersgracht 48'},
    frame: {slot: 'frame', measured: '#efeee8', why: 'white sash frames and glazing bars'},
    dark: {slot: 'frame', measured: '#202224', why: 'black doors and gable lights'},
    bronze: {slot: 'paint', measured: '#473225', why: 'brown loading door of 56 and the hoist beam of 54'},
    ochre: {slot: 'roofTile', measured: '#8a4737', why: 'red pantile canal roofs'},
    slate: {slot: 'bitumen', measured: '#46484b', why: 'flat bitumen rear roofs'},
    glass: {slot: 'glass', why: 'sash and pui glass'},
  },
  'keizersgracht-557-565': {
    brick: {slot: 'brick', measured: '#6b4f44', why: 'warm brown brick of Keizersgracht 557 and the neck-gable house 559 (close panorama TMX7316010203-002958 2023, read against the white frames)'},
    pink: {slot: 'brick', measured: '#5e4e45', why: 'greyer brown brick of 561 and 563, a shade darker than 559 in the same frame'},
    red: {slot: 'brick', measured: '#76594a', why: 'lighter red-brown brick of 565-567, the passage and the four-bay house'},
    greyBrick: {slot: 'paint', measured: '#36403c', why: 'dark green-grey shutters of the passage window column at 565'},
    stone: {slot: 'stucco', measured: '#e3e0d6', why: 'white cornices of 557 and 565-567, the gable claws and crowns, the console frieze of 563, door and carriage surrounds, dormers'},
    concrete: {slot: 'stone', measured: '#8f8e89', why: 'grey stone stoops of 557, 561-563 and 567'},
    frame: {slot: 'frame', measured: '#efeee8', why: 'white sash frames and glazing bars'},
    dark: {slot: 'frame', measured: '#202224', why: 'black doors, carriage doors, gable lights and the facade lantern'},
    bronze: {slot: 'paint', measured: '#463226', why: 'the hoist beam of 563'},
    ochre: {slot: 'roofTile', measured: '#8a4737', why: 'red pantile canal roofs and dormer caps'},
    slate: {slot: 'bitumen', measured: '#46484b', why: 'flat bitumen rear roofs'},
    glass: {slot: 'glass', why: 'sash glass'},
  },
  'keizersgracht-208-216': {
    brick: {slot: 'brick', measured: '#5e4a3f', why: 'brown brick of the neck-gable house 210 (rectified panorama TMX7316010203-001975_pano_0000_000216 2021, toned down after the ?engine=own frame read too red)'},
    red: {slot: 'brick', measured: '#674a3f', why: 'red-brown brick of the pilaster neck gable 214, a shade warmer than 210 in the same frame'},
    greyBrick: {slot: 'brick', measured: '#393634', why: 'charcoal brick of 212 under the raised cornice'},
    pink: {slot: 'brick', measured: '#45403a', why: 'palette name only: the browner charcoal brick of 208 and its giant pilasters'},
    blue: {slot: 'stucco', measured: '#d5cfbb', why: 'palette name only: the cream sandstone front of the double house 216 and the sandstone pui of 214'},
    stone: {slot: 'stucco', measured: '#e6e3da', why: 'white trim: the cornice and crest of 212, the claws, crown and door surround of 210, the pilasters, blocks and bell-gable edge of 208'},
    concrete: {slot: 'stone', measured: '#8e8d88', why: 'grey stone stoops and plinths, and the grey carved sandstone claws, crown, festoon panels and oeil-de-boeuf surrounds of 214'},
    frame: {slot: 'frame', measured: '#efeee8', why: 'white sash frames and glazing bars of 208, 210 and 212'},
    green: {slot: 'frame', measured: '#3c423e', why: 'palette name only: the dark grey-green window frames of 216'},
    copper: {slot: 'frame', measured: '#4e4136', why: 'palette name only: the dark brown window frames of 214'},
    dark: {slot: 'frame', measured: '#1f2123', why: 'black doors, the souterrain lights of 210 and the gable lights'},
    ochre: {slot: 'roofTile', measured: '#8a4737', why: 'red pantile canal roofs'},
    slate: {slot: 'bitumen', measured: '#46484b', why: 'flat bitumen rear roofs and the low deck of 216'},
    glass: {slot: 'glass', why: 'sash glass'},
  },
  'oudezijds-achterburgwal-74-82': {
    brick: {slot: 'brick', measured: '#5e4a3f', why: 'red-brown brick of 78A, the Rectorswoning (78) and Voorburgwal 101 (rectified b_20250114_1026_Track06_Sphere_00130 (2025-01, leaf-off); toned like keizersgracht-208-216 for the in-game frame)'},
    red: {slot: 'brick', measured: '#76604e', why: 'the lighter orange-brown patterned brick of the pilaster neck gable 80, a shade warmer than 78A in the same frame'},
    pink: {slot: 'brick', measured: '#614c40', why: 'palette name only: the brown brick of 82 and the corner neck gable 74'},
    greyBrick: {slot: 'brick', measured: '#4d4038', why: 'the darker brown patterned brick of 76 (b_20250114_1026_Track06_Sphere_00132)'},
    blue: {slot: 'stucco', measured: '#d5cfbb', why: 'palette name only: the cream souterrain of 82 and base of 80, the plastered frieze of 78A, the white-painted puis of 76 and 74'},
    stone: {slot: 'stucco', measured: '#e6e3da', why: 'white trim: cornices, consoles and dormer of 82, string courses and festoons of 80, the Rectorswoning claw edges and loft lintels, the claws and cartouche of 76, the bell-gable scrolls and crest of 101'},
    concrete: {slot: 'stone', measured: '#8e8d88', why: 'grey stone stoops and the grey plinths of 78A and 101'},
    frame: {slot: 'frame', measured: '#efeee8', why: 'white sash frames and glazing bars'},
    green: {slot: 'frame', measured: '#2f3230', why: 'palette name only: the dark frames of the Rectorswoning windows and loft doors and of the pui of 80'},
    dark: {slot: 'frame', measured: '#1f2123', why: 'black doors, souterrain lights and the gable lights'},
    bronze: {slot: 'paint', measured: '#7e2c27', why: 'palette name only: the red curtains of the Rectorswoning side windows and the red-lit pui windows of 76 and 74'},
    ochre: {slot: 'roofTile', measured: '#8a4737', why: 'red pantile canal roofs'},
    slate: {slot: 'bitumen', measured: '#46484b', why: 'flat bitumen rear roofs and the low link of the through-lot'},
    glass: {slot: 'glass', why: 'sash glass'},
  },
  'singel-20-34': {
    brick: {slot: 'brick', measured: '#4a3630', why: 'dark brown brick of Singel 16 (both fronts), 20, 22 and 36 (across-canal panoramas TMX7316010203-001975 2021, read against the white frames)'},
    red: {slot: 'brick', measured: '#7a3a30', why: 'red-brown brick of the neck-gable house Singel 28 and of Brouwersgracht 5'},
    pink: {slot: 'brick', measured: '#8a5a45', why: 'orange-brown brick of Singel 30 and 34'},
    copper: {slot: 'brick', measured: '#6e6258', why: 'grey-brown brick of Singel 18'},
    greyBrick: {slot: 'paint', measured: '#2e3033', why: 'charcoal-painted fronts of Singel 24, 26 and 32 (sampled #3c3633 to #393b3e between the windows)'},
    stone: {slot: 'stucco', measured: '#e4e1d7', why: 'white cornices, gable claws and crowns, balustrades and attics of 24 and 36, door surrounds, dormers'},
    white: {slot: 'stucco', measured: '#e6e4dd', why: 'plastered front of the double warehouse Brouwersgracht 1-3 and the white bands of Brouwersgracht 5'},
    concrete: {slot: 'stone', measured: '#8e8d88', why: 'grey stone stoops, basements and the stone pui of Singel 24'},
    frame: {slot: 'frame', measured: '#f0efe9', why: 'white sash frames and glazing bars'},
    dark: {slot: 'frame', measured: '#1f2123', why: 'black doors, warehouse shutters and frames, window railings, gable lights'},
    bronze: {slot: 'paint', measured: '#473225', why: 'brown varnished door of Singel 30'},
    green: {slot: 'paint', measured: '#7b2e26', why: 'oxblood-red doors and shutters of Singel 28 and 32'},
    ochre: {slot: 'roofTile', measured: '#8a4737', why: 'red pantile roofs, the hipped roof of Singel 16'},
    slate: {slot: 'bitumen', measured: '#46484b', why: 'flat bitumen rear roofs'},
    glass: {slot: 'glass', why: 'sash and door glass'},
  },
  'spiegelgracht-6-20': {
    brick: {slot: 'brick', measured: '#674e44', why: 'warm brown Spiegelgracht townhouse brick'},
    red: {slot: 'brick', measured: '#3b302c', why: 'near-black brown brick of the corner bell-gable house (pand 4, w01-120 2024 crop)'},
    greyBrick: {slot: 'brick', measured: '#2d2f31', why: 'near-black Tribal Design house with its three-sided bay, and the Dols fascia'},
    stone: {slot: 'stucco', measured: '#dcdad1', why: 'white shopfronts, cornices, the corner house stucco ground floor and bay bands'},
    concrete: {slot: 'stucco', measured: '#8a8985', why: 'grey stone souterrains and plinths'},
    frame: {slot: 'frame', measured: '#f0efe9', why: 'crisp white multi-pane sashes and canted bay trim'},
    dark: {slot: 'frame', measured: '#202224', why: 'dark gallery entrance doors'},
    bronze: {slot: 'paint', measured: '#8a2f27', why: 'red doors and gable shutter of the corner house (pand 4)'},
    ochre: {slot: 'roofTile', measured: '#8a4737', why: 'terracotta canal roofs'},
    slate: {slot: 'bitumen', measured: '#46484b', why: 'flat bitumen rear decks'},
    glass: {slot: 'glass', why: 'gallery shopfront glass and sash windows'},
  },
  'nieuwezijds-voorburgwal-159-177': {
    brick: {slot: 'brick', measured: '#5e4a40', why: 'grey-brown brick of the Tabak house, the MIU house, no. 3 and the two southern neck gables (rectified crops nzvN-0, nzvS-2, 2025; colour read against the white attics)'},
    pink: {slot: 'brick', measured: '#7a5040', why: 'orange-brown brick of the five-storey house with the stoop (crop nzvN-0, 2024 alt view)'},
    greyBrick: {slot: 'brick', measured: '#3e3c3e', why: 'charcoal brick of the house with the curved canopy and the lane-strip shops (crops nzvS-0, w03-342)'},
    blue: {slot: 'stone', measured: '#2b2c2e', why: 'black veined marble shop plinths of the MIU row (crop nzvN-0)'},
    stone: {slot: 'stucco', measured: '#dcd9cf', why: 'white Tabak shop front, neck-gable claws, attics, cornices and the canopy house ground floor'},
    concrete: {slot: 'stone', measured: '#8d8a83', why: 'grey stone stoops and the lions on the southern neck gable'},
    frame: {slot: 'frame', measured: '#efeee8', why: 'white sash frames, glazing bars and balconettes'},
    dark: {slot: 'door', measured: '#202224', why: 'dark doors and the dark shutter of the corner house neck'},
    red: {slot: 'paint', measured: '#a8322c', why: 'red triangles of the Tabak house hourglass shutters'},
    gold: {slot: 'accent', measured: '#c9a23c', why: 'gold MIU fascia lettering'},
    bronze: {slot: 'paint', measured: '#4a3428', why: 'timber lane door and the Mama Ducks fascia'},
    ochre: {slot: 'roofTile', measured: '#9c5b45', why: 'orange pantile saddles (PDOK orthophoto Actueel_orthoHR)'},
    slate: {slot: 'bitumen', measured: '#6f706e', why: 'flat roofs of the MIU house and the north-east wing (PDOK orthophoto)'},
    glass: {slot: 'glass', why: 'sashes and shop glass'},
  },
  'amstel-127-135': {
    brick: {slot: 'brick', measured: '#3b302b', why: 'brown-black brick of the canal houses 127-133 (chord crops 2025-06-19)'},
    greyBrick: {slot: 'brick', measured: '#2b2d30', why: 'charcoal painted brick of the Intercodam front and its rear warehouse'},
    pink: {slot: 'stucco', measured: '#dddbd3', why: 'off-white render of the 1950s flats'},
    concrete: {slot: 'stucco', measured: '#cbc8bf', why: 'concrete balcony slabs and solid balcony fronts of the flats'},
    stone: {slot: 'stone', measured: '#e6e4dc', why: 'white cornices, door cases, string courses, dentils and head blocks'},
    blue: {slot: 'stone', measured: '#8c8a84', why: 'grey stone souterrain plinths and stoops'},
    frame: {slot: 'frame', measured: '#f1f0ea', why: 'white sashes and the flats\' window frames'},
    dark: {slot: 'door', measured: '#1f2122', why: 'black panel doors'},
    green: {slot: 'paint', measured: '#1c1e20', why: 'the turret loggia\'s dark arched recess'},
    copper: {slot: 'paint', measured: '#2e3033', why: 'black bar railings at the balcony sides'},
    bronze: {slot: 'paint', measured: '#463226', why: 'timber hoist beams and the warehouse door'},
    red: {slot: 'roofTile', measured: '#7a5048', why: 'the Intercodam\'s red-brown tiled front saddle (PDOK orthophoto, muted)'},
    white: {slot: 'roofTile', measured: '#6f706d', why: 'grey tiled saddles of 127-133 (PDOK orthophoto: #8d8e89 lit, #31415b shade)'},
    slate: {slot: 'bitumen', measured: '#46484b', why: 'flat bitumen roof decks'},
    glass: {slot: 'glass', why: 'sashes, shop glass and the flats\' windows'},
  },

};

/**
 * The glTF extras a declared tag writes over the inferred ones (`base`: inferredSlotExtras of the palette name and colour).
 * Without `measured` this is exactly the pre-#226 tag: slot and tag mark over the inferred extras.
 */
export function tagExtras<B extends {tint: string}>(base: B, tag: SlotTag): B & {materialSlot: MaterialSlot; materialSlotTag: string; tintSource?: 'measured'} {
  if (tag.measured !== undefined && !/^#[0-9a-f]{6}$/.test(tag.measured)) throw Error(`measured tint must be #rrggbb lower case: ${tag.measured}`);
  return {...base, materialSlot: tag.slot, materialSlotTag: MATERIAL_SLOT_TAG, ...(tag.measured ? {tint: tag.measured, tintSource: 'measured' as const} : {})};
}

/** The declared slot for a palette name in a model, if any. */
export const slotTagFor = (id: string, materialName: string): SlotTag | undefined => MATERIAL_SLOT_TAGS[id]?.[materialName];

/**
 * A spec-stated wall colour (`materialOverrides` of the landmark's spec) drawn as stated. Unmeasured, the city look maps a
 * brick/accent tint into the city range and paints it on a period brick cell (palette.ts `cityTint` -> `cityWallTint`), so
 * Victoriabad's stated #5f4b41 drew orange; `tintSource: 'measured'` takes the measured path instead (`cityMeasuredWallTint`:
 * the canal brick cell, divided by its mean). Only brick/accent slots, only when the material's colour is the stated one, and
 * never over a tag's own measured tint. Without an override the extras come back unchanged (same object).
 */
export function statedOverrideExtras<B extends {materialSlot: MaterialSlot; tint: string; tintSource?: 'measured'}>(base: B, override: string | undefined, hex: string): B | (B & {tintSource: 'measured'}) {
  if (override === undefined || override.toLowerCase() !== hex.toLowerCase() || base.tintSource !== undefined) return base;
  return base.materialSlot === 'brick' || base.materialSlot === 'accent' ? {...base, tintSource: 'measured' as const} : base;
}
