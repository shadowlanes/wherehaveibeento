// One drawing per country, as SVG markup 320 wide, from y -10 down to the ground at y 240.
// Shapes are filled with the drawing's grey. Classes: "w" is a white fill, "l" a white line,
// "g" a grey line and "o" a grey shape with a white edge, to stand out from what is behind it.
// To add a country, add its code here: nothing else is needed.

const each = (list, draw) => list.map(draw).join("");
const mirror = (art) => `${art}<g transform="translate(320 0) scale(-1 1)">${art}</g>`;
const at = (x, y, scale, art) => `<g transform="translate(${x} ${y}) scale(${scale})">${art}</g>`;

const box = (x, y, width, height) => `M${x} ${y}h${width}v${height}h${-width}Z`;
const arch = (x, w, top, base) =>
  `M${x - w / 2} ${base}V${top + w * 0.55}Q${x - w / 2} ${top + w * 0.2} ${x} ${top}Q${x + w / 2} ${top + w * 0.2} ${x + w / 2} ${top + w * 0.55}V${base}Z`;
const onion = (x, base, r) =>
  `M${x - r * 0.8} ${base}C${x - r * 1.35} ${base - r * 0.75} ${x - r * 0.75} ${base - r * 1.35} ${x} ${base - r * 2}C${x + r * 0.75} ${base - r * 1.35} ${x + r * 1.35} ${base - r * 0.75} ${x + r * 0.8} ${base}Z`;
const dome = (x, base, w, h) => `M${x - w} ${base}C${x - w} ${base - h * 1.3} ${x + w} ${base - h * 1.3} ${x + w} ${base}Z`;
const spire = (x, base, w, h) =>
  `M${x - w} ${base}C${x - w} ${base - h * 0.6} ${x - w * 0.35} ${base - h * 0.88} ${x} ${base - h}C${x + w * 0.35} ${base - h * 0.88} ${x + w} ${base - h * 0.6} ${x + w} ${base}Z`;
const lines = (ys, x1, x2) => each(ys, (y) => `M${x1} ${y}H${x2}`);

const tajSide = `
  <path d="M22 222V84h14V222ZM19 128h20v4H19ZM19 174h20v4H19ZM18 82h22v5H18ZM22 82q0-13 7-18q7 5 7 18ZM28 54h2v12h-2Z"/>
  <path d="M78 222V128l14-12h36V222Z"/>
  <path d="${onion(107, 108, 13)}M96 108h22v9H96ZM106 74h2v12h-2Z"/>
  <path class="w" d="${arch(103, 20, 134, 166)}${arch(103, 20, 178, 214)}"/>
  <path class="l" d="M88 172H124M84 124V222"/>`;

const mosqueSide = `
  <path d="M8 240V106h12V240ZM5 104h18v5H5ZM9 104V88h10v16ZM7 86h14v4H7ZM9 86q0-9 5-14q5 5 5 14ZM13 62h2v12h-2Z"/>
  <path class="l" d="M8 140H20M8 176H20"/>
  <path d="M30 240V196H92V240Z"/>
  <path class="w" d="${each([42, 61, 80], (x) => arch(x, 11, 206, 240))}"/>
  <path d="M84 240V168H132V240Z"/>
  <path class="w" d="${each([98, 118], (x) => arch(x, 12, 184, 232))}"/>`;

const petronasTower = `
  <path d="M82 240V112H87V84H92V60H97V42H101V28H105V14H107V-8H109V14H111V28H115V42H119V60H124V84H129V112H134V240Z"/>
  <path class="l" d="${lines([126, 154, 168, 182, 196, 210, 224], 82, 134)}${lines([98, 112], 87, 129)}${lines([72, 84], 92, 124)}${lines([51, 60], 97, 119)}M99 112V240M117 112V240"/>`;

// A Thai temple tower, 212 tall, standing at 0,0.
const prang = `
  <path d="M-62 0V-16H-52V-34H-43V-50H-34V-66H-25L-20 -100C-19 -130 -15 -160 -6 -184Q0 -194 6 -184C15 -160 19 -130 20 -100L25 -66H34V-50H43V-34H52V-16H62V0ZM-1.5 -186V-212H1.5V-186Z"/>
  <path class="l" d="M-52 -16H52M-43 -34H43M-34 -50H34M-25 -66H25M-22 -84H22M-20 -100H20M-19 -116H19M-18 -132H18M-15 -148H15M-12 -164H12M-7 -100V-160M7 -100V-160"/>
  <path class="w" d="${arch(0, 13, -92, -68)}M-5 -4L-3 -48H3L5 -4Z"/>`;

const giantHand = `
  <path d="M58 240C66 208 74 186 70 160C66 142 74 128 92 128C112 126 120 138 116 156C110 186 118 214 128 240Z"/>
  <path class="g" stroke-width="12" stroke-linecap="round" d="M76 146Q58 112 50 66M86 138Q76 100 76 50M97 138Q99 98 102 50M108 142Q120 110 126 64M112 158Q136 144 146 118"/>
  <path class="l" d="M82 158Q92 170 106 160M80 196Q90 202 104 198"/>`;

const lotusTower = (x, base, w, h) => `
  <path class="o" d="M${x - w} ${base}V${base - h * 0.3}C${x - w * 1.1} ${base - h * 0.62} ${x - w * 0.4} ${base - h * 0.84} ${x} ${base - h}C${x + w * 0.4} ${base - h * 0.84} ${x + w * 1.1} ${base - h * 0.62} ${x + w} ${base - h * 0.3}V${base}Z"/>
  <path class="l" d="${lines([0.3, 0.42, 0.54, 0.66, 0.77].map((part) => base - h * part), x - w, x + w)}"/>
  <path class="w" d="${arch(x, w * 0.6, base - h * 0.24, base)}"/>`;

const stupa = (x, base, r) =>
  `<path class="o" d="M${x - r * 1.15} ${base}V${base - r * 0.3}H${x - r}C${x - r} ${base - r * 1.2} ${x - r * 0.7} ${base - r * 1.7} ${x - r * 0.25} ${base - r * 1.75}L${x} ${base - r * 2.9}L${x + r * 0.25} ${base - r * 1.75}C${x + r * 0.7} ${base - r * 1.7} ${x + r} ${base - r * 1.2} ${x + r} ${base - r * 0.3}H${x + r * 1.15}V${base}Z"/>`;

const villa = (x, y) => `
  <path class="o" d="M${x - 52} ${y}Q${x - 18} ${y - 18} ${x - 7} ${y - 50}H${x + 7}Q${x + 18} ${y - 18} ${x + 52} ${y}Z"/>
  <path d="${box(x - 38, y, 76, 36)}${box(x - 58, y + 36, 116, 6)}"/>
  <path class="w" d="${box(x - 28, y + 8, 16, 28)}${box(x - 6, y + 8, 34, 18)}"/>
  <path class="l" d="M${x - 24} ${y - 12}H${x + 24}M${x - 13} ${y - 28}H${x + 13}M${x + 11} ${y + 8}v18"/>
  <path class="g" stroke-width="4" d="${each([-50, -20, 20, 50], (dx) => `M${x + dx} ${y + 40}V226`)}"/>`;

const pagodaRoof = (x, y, w) =>
  `<path class="o" d="M${x - w} ${y}Q${x - w * 0.62} ${y - 4} ${x - w * 0.42} ${y - 15}H${x + w * 0.42}Q${x + w * 0.62} ${y - 4} ${x + w} ${y}L${x + w * 0.6} ${y + 4}H${x - w * 0.6}Z"/>`;

const wallTower = (x, y, w, h) => `
  <path class="o" d="${box(x, y, w, h)}"/>
  <path class="g" stroke-width="${w * 0.14}" stroke-dasharray="${w * 0.2} ${w * 0.2}" d="M${x - w * 0.05} ${y - w * 0.06}h${w * 1.1}"/>
  <path class="w" d="${each([0.22, 0.5, 0.78], (part) => arch(x + w * part, w * 0.16, y + w * 0.28, y + w * 0.56))}"/>
  <path class="l" d="M${x} ${y + w * 0.14}h${w}"/>`;

const sagradaTower = (x, w, h) => `
  <path class="o" d="${spire(x, 200, w, h)}"/>
  <circle cx="${x}" cy="${200 - h}" r="4"/>
  <path class="l" stroke-dasharray="7 4" d="M${x - w * 0.4} 190V${200 - h * 0.62}M${x + w * 0.4} 190V${200 - h * 0.62}M${x} 190V${200 - h * 0.8}"/>`;

const hagiaMinaret = (x, top) => `
  <path class="o" d="M${x - 6} 240V${top + 34}H${x + 6}V240Z"/>
  <path d="${box(x - 9, top + 62, 18, 5)}M${x - 6} ${top + 35}L${x} ${top}L${x + 6} ${top + 35}Z"/>`;

export const landmarks = {
  AE: {
    name: "Burj Khalifa",
    art: `<path d="M10 240V206h22v-14h16v48ZM52 240V178l20-10v72ZM76 240V200h24v40ZM222 240V188h20v52ZM246 240V164q18 4 22 24v52ZM272 240V204h34v36Z"/>
      <path class="l" d="M62 184V236M232 196V236M256 178V236M18 214V236M84 208V236M92 208V236M282 212V236M294 212V236"/>
      <path d="M159 -8h2l1 38h3v24h4v24h5v26h6v28h7v30h8v30h9v48H116v-34h8v-28h7v-30h7v-28h6V96h6V70h5V42h3Z"/>
      <path class="l" d="M160 40V240M152 74V240M168 80V240M144 100V240M176 106V240M136 130V240M184 134V240M126 176V240M194 166V240M150 96H170M144 124H176M136 156H184M128 188H196"/>`,
  },
  AM: {
    name: "Khor Virap and Mount Ararat",
    art: `<path opacity=".55" d="M0 240V186Q56 150 100 56Q120 22 142 48Q168 108 206 136Q232 98 252 106Q280 148 320 182V240Z"/>
      <path class="l" d="M84 88L100 78L112 94L124 76L136 92L146 78L160 88M220 124L234 118L242 130L252 118L266 126"/>
      <path class="o" d="M20 242Q70 212 120 206H230Q280 214 310 242Z"/>
      <path class="o" d="M84 212V180H246V212Z"/>
      <path class="o" d="M134 206V160L162 142L190 160V206Z"/>
      <path class="o" d="M147 152V122H177V152ZM142 123L162 86L182 123Z"/>
      <path class="o" d="M204 206V164H224V206ZM200 165L214 146L228 165Z"/>
      <path class="w" d="${arch(162, 13, 176, 206)}${arch(155, 5, 128, 146)}${arch(169, 5, 128, 146)}${arch(214, 8, 172, 186)}${each([96, 112, 238], (x) => arch(x, 6, 188, 200))}"/>
      <path class="g" stroke-width="2.5" d="M162 88V74M157 79H167"/>`,
  },
  AU: {
    name: "Sydney Opera House",
    art: `<path class="o" d="M306 216C304 178 282 148 238 130C250 156 252 188 246 216Z"/>
      <path class="o" d="M116 216C112 138 152 66 230 24C206 74 198 150 212 216Z"/>
      <path class="o" d="M58 216C58 158 90 106 152 76C132 112 126 166 136 216Z"/>
      <path class="o" d="M12 216C14 176 38 144 84 124C70 150 66 184 72 216Z"/>
      <path class="l" d="M230 24C176 82 158 150 164 216M152 76C108 116 92 166 94 216M84 124C52 150 40 182 40 216M238 130C270 154 280 184 280 216"/>
      <path d="M4 240V226L14 214H306L316 226V240Z"/>
      <path class="l" d="M4 227H316M18 220H302"/>`,
  },
  AZ: {
    name: "Flame Towers",
    art: `<path d="M50 232C30 176 52 108 112 50C104 104 130 156 116 232Z"/>
      <path d="M126 232C106 160 124 78 184 0C174 66 214 132 194 232Z"/>
      <path d="M206 232C196 172 220 122 214 66C268 114 292 176 268 232Z"/>
      <path class="l" d="${each([70, 88, 106, 124, 142, 160, 178, 196, 214], (y) => `M${y < 88 ? 90 : 38} ${y + 6}Q80 ${y - 4} 122 ${y + 6}`)}${each([24, 42, 60, 78, 96, 114, 132, 150, 168, 186, 204, 220], (y) => `M${y < 60 ? 146 : 116} ${y + 6}Q160 ${y - 5} 203 ${y + 6}`)}${each([88, 106, 124, 142, 160, 178, 196, 214], (y) => `M205 ${y + 6}Q246 ${y - 4} 284 ${y + 6}`)}"/>
      <path d="M22 240V230H298V240Z"/>`,
  },
  BH: {
    name: "Bahrain World Trade Center",
    art: `${mirror(`<path d="M44 240C54 132 82 54 130 -4C124 80 128 164 134 240Z"/>
      <path class="l" d="${each([44, 62, 80, 98, 116, 134, 152, 170, 188, 206, 224], (y) => `M40 ${y + 8}Q90 ${y - 2} 134 ${y}`)}M130 -4C100 70 88 150 88 240"/>`)}
      <path d="${each([76, 132, 188], (y) => box(124, y - 3, 72, 6))}"/>
      ${each([76, 132, 188], (y) => `<path class="g" stroke-width="4.5" stroke-linecap="round" d="M160 ${y}V${y - 25}M160 ${y}L181.6 ${y + 12.5}M160 ${y}L138.4 ${y + 12.5}"/><circle class="o" cx="160" cy="${y}" r="6"/>`)}`,
  },
  BR: {
    name: "Christ the Redeemer",
    art: `<path opacity=".55" d="M0 240Q50 226 84 206Q118 186 136 184H184Q204 186 232 206Q270 230 320 240Z"/>
      <path class="o" d="M134 214V186H186V214Z"/>
      <path d="M134 190C142 150 144 116 141 92L40 74Q34 72 24 74Q22 66 30 64L48 62L146 58H174L272 62L290 64Q298 66 296 74Q286 72 280 74L179 92C176 116 178 150 186 190Z"/>
      <path d="M62 72L66 92L142 104V80ZM258 72L254 92L178 104V80Z"/>
      <path d="M152 62V48C144 38 146 16 160 16C174 16 176 38 168 48V62Z"/>
      <path class="l" d="M150 60Q160 72 170 60M152 78C158 110 156 150 152 188M166 84C164 120 166 156 168 188M146 104Q160 120 176 98M134 200H186"/>`,
  },
  CN: {
    name: "Great Wall of China",
    art: `<path opacity=".5" d="M0 240V130L46 96L88 122L150 52L196 84L262 14L320 70V240Z"/>
      <path class="o" d="M-4 242V196L60 164L128 178L190 128L232 124L272 68L324 88V104L280 84L246 140L200 146L142 206L68 194L30 242Z"/>
      <path class="g" stroke-width="6" stroke-dasharray="7 5" d="M0 191L60 160L128 174L188 124L231 120L271 64L320 84"/>
      <path class="l" d="M0 208L62 176L132 190L194 137L238 132L275 76L320 95"/>
      <path d="M0 240Q90 204 170 214Q250 192 320 200V240Z"/>
      ${wallTower(262, 38, 26, 38)}${wallTower(178, 92, 40, 54)}${wallTower(44, 112, 66, 88)}`,
  },
  DE: {
    name: "Brandenburg Gate",
    art: `<path d="${box(30, 230, 260, 10)}${box(38, 120, 244, 14)}${box(32, 110, 256, 10)}${box(46, 90, 228, 20)}${box(96, 76, 128, 14)}"/>
      <path d="${each([44, 86, 128, 170, 212, 254], (x) => `${box(x, 138, 22, 86)}${box(x - 3, 132, 28, 7)}${box(x - 3, 223, 28, 8)}`)}"/>
      <path class="l" d="${each([44, 86, 128, 170, 212, 254], (x) => `M${x + 7} 142V220M${x + 15} 142V220`)}M32 120H288M46 110H274M96 90H224M38 127H282"/>
      <path d="${box(2, 172, 36, 68)}M-2 172L20 158L38 172Z${box(282, 172, 36, 68)}M282 172L300 158L322 172Z"/>
      <path class="w" d="${each([10, 22, 290, 302], (x) => box(x, 184, 7, 50))}"/>
      ${each([118, 136, 170, 188], (x) => `<path d="M${x} 76V60Q${x - 2} 50 ${x + 3} 42L${x + 6} 36L${x + 10} 43Q${x + 15} 52 ${x + 13} 60V76H${x + 10}V66H${x + 3}V76Z"/>`)}
      <path d="M151 76V52Q151 40 156 36V26Q160 18 164 26V36Q169 40 169 52V76Z"/>
      <path d="M152 46Q136 40 134 22Q148 28 156 38ZM168 46Q184 40 186 22Q172 28 164 38Z"/>
      <path class="g" stroke-width="2.5" d="M172 60V4M166 12H178"/><circle cx="172" cy="6" r="5"/>`,
  },
  EG: {
    name: "Pyramids of Giza and the Sphinx",
    art: `<path opacity=".6" d="M-2 240L72 142L146 240Z"/>
      <path class="o" d="M66 242L196 62L326 242Z"/>
      <path class="w" opacity=".45" d="M196 62L236 242H326Z"/>
      <path class="l" d="M196 62L236 240${each([[100, 168, 204], [126, 150, 210], [152, 131, 216], [178, 112, 222], [204, 93, 228]], ([y, a, b]) => `M${a} ${y}L${b} ${y + 4}`)}"/>
      <path class="o" d="M24 242V230Q24 224 32 224H68L70 210Q60 206 61 196Q56 172 78 170Q98 170 101 194L108 212Q140 200 166 212Q182 220 180 242Z"/>
      <path class="l" d="M72 208Q82 212 90 204L92 182M66 188H76M67 199H74M108 212Q112 226 104 236H40M146 238Q142 220 160 218"/>`,
  },
  ES: {
    name: "Sagrada Família",
    art: `<g opacity=".6">${sagradaTower(160, 19, 204)}</g><path class="g" stroke-width="3" d="M160 -4V-10M155 -7H165"/>
      ${sagradaTower(88, 13, 140)}${sagradaTower(232, 13, 140)}${sagradaTower(120, 14, 170)}${sagradaTower(200, 14, 170)}
      <path class="o" d="M52 242V196L72 176L94 194L112 162L134 186L160 134L186 186L208 162L226 194L248 176L268 196V242Z"/>
      <path class="w" d="${arch(160, 32, 176, 240)}${arch(112, 22, 196, 240)}${arch(208, 22, 196, 240)}${arch(72, 13, 206, 240)}${arch(248, 13, 206, 240)}"/>
      <path d="${arch(160, 20, 192, 240)}"/>
      <circle class="w" cx="160" cy="162" r="7"/>`,
  },
  FR: {
    name: "Eiffel Tower",
    art: `<path d="M74 240C116 196 144 110 156 6V-8H164V6C176 110 204 196 246 240H208Q200 200 160 200Q120 200 112 240Z"/>
      <path class="w" d="M160 34L152 92H168ZM150 108L141 146H179L170 108ZM133 164L122 186Q140 178 160 178Q180 178 198 186L187 164Z"/>
      <path class="g" stroke-width="2.5" d="M156 60L168 92M164 60L152 92M149 112L178 146M171 112L142 146M134 164L160 180L186 164M150 164L136 184M170 164L184 184"/>
      <path class="l" d="M92 238L118 204M106 238L126 198M88 226L112 232M100 212L118 218M228 238L202 204M214 238L194 198M232 226L208 232M220 212L202 218"/>
      <path d="${box(150, 14, 20, 5)}${box(140, 95, 40, 10)}${box(120, 150, 80, 12)}"/>
      <path class="l" d="M140 100H180M120 156H200"/>`,
  },
  GB: {
    name: "Big Ben",
    art: `${mirror(`<path d="M4 240V196H132V240Z"/><path d="${each([6, 32, 58, 84, 110], (x) => `${box(x, 186, 8, 54)}M${x} 186l4 -14l4 14Z`)}"/>
      <path class="l" d="M4 202H132M4 220H132"/><path class="w" d="${each([19, 27, 45, 53, 71, 79, 97, 105], (x) => `${arch(x, 4, 205, 217)}${arch(x, 4, 223, 236)}`)}"/>`)}
      <path class="o" d="M131 242V108H189V242Z"/>
      <path d="${box(126, 58, 68, 50)}${box(121, 52, 78, 7)}M129 52L140 32H180L191 52ZM143 32V20H177V32ZM140 20L160 -10L180 20Z"/>
      <circle class="w" cx="160" cy="83" r="20"/><circle class="g" stroke-width="2.5" cx="160" cy="83" r="16"/>
      <path class="g" stroke-width="3" d="M160 83V70M160 83L169 88"/>
      <path class="l" d="M126 108H194M142 112V240M151 112V240M160 112V240M169 112V240M178 112V240M131 142H189M131 174H189M131 206H189M140 32H180"/>
      <path class="w" d="${each([149, 156, 164, 171], (x) => arch(x, 4, 22, 31))}"/>`,
  },
  GE: {
    name: "Gergeti Trinity Church",
    art: `<path opacity=".55" d="M0 240L64 130L98 148L188 -2L224 60L244 52L320 196V240Z"/>
      <path class="l" d="M152 58L164 68L176 52L186 72L196 50L206 62L217 48"/>
      <path class="o" d="M-2 242Q50 216 96 208H226Q280 218 322 242Z"/>
      <path class="o" d="M104 212V166L142 142L180 166V212Z"/>
      <path class="o" d="M126 152V106H158V152ZM121 107L142 64L163 107Z"/>
      <path class="o" d="M196 212V172H222V212ZM191 173L209 146L227 173Z"/>
      <path class="w" d="${arch(142, 13, 180, 212)}${arch(134, 5, 114, 142)}${arch(142, 5, 114, 142)}${arch(150, 5, 114, 142)}${arch(209, 11, 180, 200)}"/>
      <path class="g" stroke-width="2.5" d="M142 66V50M137 56H147"/>`,
  },
  ID: {
    name: "Borobudur",
    art: `<path d="${box(4, 222, 312, 18)}${box(24, 204, 272, 18)}${box(46, 186, 228, 18)}${box(68, 168, 184, 18)}${box(90, 152, 140, 16)}${box(114, 136, 92, 16)}"/>
      ${stupa(160, 138, 34)}
      ${each([100, 122, 198, 220], (x) => stupa(x, 153, 9))}${each([78, 242], (x) => stupa(x, 169, 9))}${each([56, 264], (x) => stupa(x, 187, 8))}${each([34, 286], (x) => stupa(x, 205, 8))}${each([14, 306], (x) => stupa(x, 223, 8))}
      <path class="l" d="M4 222H316M24 204H296M46 186H274M68 168H252M90 152H230M114 136H206M126 108Q160 118 194 108"/>
      <path class="w" d="${each([20, 44, 68, 92, 116, 204, 228, 252, 276, 300], (x) => arch(x, 8, 226, 237))}${each([40, 64, 88, 112, 208, 232, 256, 280], (x) => arch(x, 8, 208, 219))}${each([64, 88, 112, 208, 232, 256], (x) => arch(x, 8, 190, 201))}"/>
      <path class="o" d="M142 242L150 152H170L178 242Z"/>
      <path class="l" d="${lines([164, 174, 184, 194, 204, 214, 224, 233], 142, 178)}"/>`,
  },
  IE: {
    name: "Pint of stout",
    art: `<path d="M104 34C100 84 118 132 122 236Q122 240 128 240H192Q198 240 198 236C202 132 220 84 216 34Z"/>
      <path class="w" d="M109 40C108 52 109 60 110 68H210C211 60 212 52 211 40Z"/>
      <path d="M106 42Q104 28 118 27Q132 20 146 25Q162 18 178 25Q194 20 204 27Q216 29 214 42Z" opacity=".55"/>
      <path class="l" d="M122 84C126 122 134 160 135 222M130 229H190M198 84C195 104 192 118 190 132"/>`,
  },
  IN: {
    name: "Taj Mahal",
    art: `<path d="M4 240V222H316V240Z"/>${mirror(tajSide)}
      <path d="M124 222V104h72V222Z"/><path d="M130 104V88h60v16Z"/><path d="${onion(160, 90, 33)}M158.5 4h3v24h-3Z"/>
      <path class="l" d="M130 90H190M124 108H196M133 222V117H187V222"/>
      <path class="w" d="${arch(160, 40, 128, 222)}"/><path d="${arch(160, 25, 154, 222)}"/>
      <path class="l" d="M4 231H316"/>`,
  },
  IT: {
    name: "Colosseum",
    art: `<path opacity=".6" d="M150 240V104Q220 104 308 134V240Z"/>
      <path class="w" d="${each([218, 238, 258, 278, 296], (x) => arch(x, 9, 128 + (x - 218) * 0.22, 146 + (x - 218) * 0.18))}"/>
      <path class="o" d="M10 230V84Q80 58 172 64L190 68L198 98L214 100L222 132L238 134L246 156Q286 158 312 166V230Q160 252 10 230Z"/>
      <path class="l" d="M10 116Q90 96 202 100M10 154Q110 138 240 142M10 192Q160 182 312 194M10 84Q80 62 172 68"/>
      <path class="w" d="${each([26, 48, 71, 95, 119, 143, 167], (x) => arch(x, 7, 92 - x * 0.08, 104 - x * 0.08))}${each([24, 46, 70, 95, 121, 147, 172, 195], (x) => arch(x, 14, 122 - x * 0.06, 148 - x * 0.05))}${each([24, 46, 70, 95, 121, 147, 173, 199, 224], (x) => arch(x, 15, 159 - x * 0.03, 186 - x * 0.02))}${each([24, 46, 70, 95, 121, 147, 173, 199, 225, 251, 275, 297], (x) => arch(x, 15, 200, 229 + 6 * Math.sin((x / 320) * Math.PI)))}"/>`,
  },
  JO: {
    name: "The Treasury, Petra",
    art: `<path opacity=".5" d="M8 240L16 120L6 60L30 8L70 -6H250L292 10L312 66L304 130L312 240Z"/>
      <path class="o" d="M58 242V126H262V242Z"/>
      <path class="o" d="M100 126L160 98L220 126Z"/>
      <path class="w" d="${each([78, 112, 188, 222], (x) => box(x, 146, 20, 82))}${box(146, 146, 28, 82)}"/>
      <path d="${box(151, 162, 18, 66)}${each([82, 226], (x) => arch(x + 6, 11, 172, 214))}"/>
      <path class="l" d="M58 138H262M58 231H262"/>
      <path class="o" d="M58 104V52H104V104ZM52 53L106 28V53ZM262 104V52H216V104ZM268 53L214 28V53Z"/>
      <path class="o" d="M132 102V54H188V102ZM124 55Q152 48 156 24H164Q168 48 196 55Z"/>
      <circle class="o" cx="160" cy="16" r="9"/>
      <path class="w" d="${box(69, 62, 8, 38)}${box(87, 62, 8, 38)}${box(225, 62, 8, 38)}${box(243, 62, 8, 38)}${arch(160, 16, 62, 96)}${box(139, 62, 6, 36)}${box(175, 62, 6, 36)}"/>`,
  },
  JP: {
    name: "Mount Fuji and a pagoda",
    art: `<path opacity=".6" d="M-2 240C60 206 96 130 122 62H166C196 134 236 206 322 240Z"/>
      <path class="l" d="M100 114L118 124L130 104L142 128L154 102L166 126L176 106L190 116"/>
      <path class="o" d="${box(212, 88, 40, 150)}"/>
      ${each([[218, 52], [188, 48], [158, 44], [128, 40], [98, 36]], ([y, w]) => pagodaRoof(232, y - 4, w))}
      <path class="g" stroke-width="3" d="M232 80V30M227 40H237M226 48H238M225 56H239M224 64H240"/>
      <path class="w" d="${each([222, 192, 162, 132, 102], (y) => `${box(218, y, 7, 9)}${box(239, y, 7, 9)}`)}${box(228, 222, 8, 18)}"/>
      <path d="M186 240V234H278V240ZM0 240Q30 222 54 232Q76 218 100 232Q130 224 150 240Z"/>`,
  },
  KH: {
    name: "Angkor Wat",
    art: `${lotusTower(48, 200, 15, 78)}${lotusTower(272, 200, 15, 78)}${lotusTower(98, 190, 19, 120)}${lotusTower(222, 190, 19, 120)}${lotusTower(160, 184, 25, 180)}
      <path class="o" d="M66 212V184H254V212Z"/>
      <path class="o" d="M2 232V206L12 198H308L318 206V232Z"/>
      <path class="o" d="M132 232V194L160 172L188 194V232Z"/>
      <path class="w" d="${each([14, 26, 38, 50, 62, 74, 86, 98, 110, 122, 198, 210, 222, 234, 246, 258, 270, 282, 294, 306], (x) => box(x - 3, 212, 6, 18))}${arch(160, 16, 198, 232)}${each([78, 90, 102, 114, 126, 194, 206, 218, 230, 242], (x) => box(x - 2, 188, 4, 9))}"/>
      <path d="M0 240V231H320V240Z"/>`,
  },
  LK: {
    name: "Sigiriya",
    art: `<path opacity=".5" d="M0 240V204Q40 184 80 190Q160 170 240 188Q290 182 320 204V240Z"/>
      <path class="o" d="M56 222L64 176L54 140L62 96L58 72L76 58L128 50L196 46L226 56L240 84L236 108L254 136L258 172L284 222Z"/>
      <path d="M118 52V42H140V34H186V42H206V50Z"/>
      <path class="l" d="M84 64C80 104 92 140 84 214M112 60C106 96 116 120 110 160M150 54C156 90 144 120 150 158M190 52C184 96 196 130 190 186M218 62C224 100 216 142 234 206M62 110Q96 120 118 112M198 124Q220 116 238 112M118 48H206"/>
      <path class="o" d="M138 242L146 168H174L182 242Z"/>
      <path class="l" d="${lines([178, 187, 196, 205, 214, 223, 232], 138, 182)}"/>
      ${mirror(`<path class="o" d="M92 242V222Q92 202 113 202Q134 202 134 222V242Z"/><path class="l" d="M103 224V240M113 222V240M123 224V240"/>
      <path class="o" d="M-2 242V222Q4 208 18 212Q26 198 42 206Q58 200 66 214Q82 214 84 242Z"/>`)}`,
  },
  MV: {
    name: "Overwater villas",
    art: `${villa(248, 128)}${villa(142, 146)}
      <path d="M20 240Q28 212 62 208Q88 212 98 240Z"/>
      <path class="g" stroke-width="7" stroke-linecap="round" d="M62 212Q48 150 62 76"/>
      <path d="M62 78Q36 44 2 66Q36 62 62 78ZM62 78Q28 74 10 108Q36 84 62 78ZM62 78Q58 36 26 22Q48 44 62 78ZM62 78Q74 34 108 30Q80 48 62 78ZM62 78Q92 54 120 78Q90 70 62 78ZM62 78Q92 82 104 112Q84 88 62 78Z"/>
      <circle cx="56" cy="84" r="5"/><circle cx="67" cy="85" r="5"/>
      <path class="g" stroke-width="3" d="M100 232Q112 226 124 232T148 232T172 232T196 232T220 232T244 232T268 232T292 232T316 232"/>`,
  },
  MY: {
    name: "Petronas Towers",
    art: `${mirror(petronasTower)}
      <path class="g" stroke-width="3" d="M160 142L133 184M160 142L187 184"/><path d="${box(133, 132, 54, 10)}"/><path class="l" d="M134 137H186"/>
      <path d="M44 240V214H276V240Z"/><path class="l" d="M44 222H276"/><path class="w" d="${each([62, 146, 160, 174, 258], (x) => box(x - 4, 226, 8, 14))}"/>`,
  },
  OM: {
    name: "Sultan Qaboos Grand Mosque",
    art: `${mirror(mosqueSide)}
      <path d="M118 168h84V150h-84Z"/><path d="${onion(160, 150, 38)}M158.5 54h3v24h-3Z"/>
      <path class="l" d="M160 76C142 100 138 126 144 150M160 76C178 100 182 126 176 150M160 76V150M124 124Q160 136 196 124M132 104Q160 113 188 104M118 159H202"/>
      <path d="M130 240V158h60v82Z"/><path class="w" d="${arch(160, 34, 174, 240)}"/><path d="${arch(160, 20, 190, 240)}"/>
      <path d="M226 240V44h16V240ZM222 100h24v5H222ZM222 42h24v6H222ZM227 42V22h14v20ZM225 19h18v4H225ZM227 19q0-9 7-14q7 5 7 14ZM233 -4h2v12h-2Z"/>
      <path class="l" d="M226 72H242M226 136H242M226 168H242M234 26V40"/>`,
  },
  PH: {
    name: "El Nido",
    art: `<path opacity=".5" d="M84 214L96 142L112 128L122 92L138 82L150 108L168 100L182 140L196 150L206 214Z"/>
      <path class="o" d="M-2 216V104L12 78L24 88L36 40L54 22L68 34L76 66L90 60L100 104L114 118L120 160L112 216Z"/>
      <path class="o" d="M196 216L190 164L204 124L216 116L224 58L242 18L262 6L276 30L284 62L298 56L308 96L322 108V216Z"/>
      <path class="l" d="M36 60L30 110L38 150M60 44L66 92L58 140M86 84L82 130L92 172M18 104L14 160M244 40L236 96L246 140M266 30L270 84L262 128M294 80L288 130L298 176M218 134L212 180"/>
      <path class="o" d="M62 212Q84 226 112 226H214Q240 224 262 202L268 206Q256 236 226 242H112Q76 240 62 212Z"/>
      <path class="o" d="M116 204L124 188H204L212 204Z"/>
      <path class="g" stroke-width="3" d="M124 202V228M164 202V228M204 202V228M164 190V120M164 124L76 214M164 124L254 208"/>
      <path class="g" stroke-width="2.5" d="M0 236Q10 230 20 236T40 236T60 236M262 236Q272 230 282 236T302 236T320 236"/>`,
  },
  SG: {
    name: "Marina Bay Sands",
    art: `${each([44, 130, 216], (x) => `<path d="M${x} 230L${x + 14} 66H${x + 46}L${x + 60} 230H${x + 38}L${x + 31} 120L${x + 24} 230Z"/>
      <path class="l" d="${lines([84, 100, 116, 132, 148, 164, 180, 196, 212], x, x + 60)}M${x + 31} 66V122"/>`)}
      <path d="M12 44H300Q310 44 316 40Q312 66 280 68H50Q22 66 12 44Z"/>
      <path class="l" d="M18 53H308"/>
      <path d="${each([70, 92, 150, 172, 236, 258], (x) => dome(x, 44, 8, 11))}${box(108, 34, 26, 10)}${box(194, 34, 26, 10)}"/>
      <path d="M8 240V229H312V240Z"/>`,
  },
  TH: {
    name: "Wat Arun",
    art: `${at(46, 240, 0.58, prang)}${at(274, 240, 0.58, prang)}${at(160, 240, 1.14, prang)}`,
  },
  TR: {
    name: "Hagia Sophia",
    art: `${hagiaMinaret(66, 20)}${hagiaMinaret(254, 20)}
      <path class="o" d="${dome(160, 98, 58, 50)}"/><path class="o" d="${box(104, 96, 112, 18)}"/>
      <path class="g" stroke-width="3" d="M160 50V28"/><circle cx="160" cy="30" r="4"/>
      <path class="o" d="${dome(106, 152, 40, 42)}${dome(214, 152, 40, 42)}"/>
      <path class="o" d="M112 242V126Q160 98 208 126V242Z"/>
      <path class="o" d="M46 242V152H112V242ZM208 242V152H274V242Z"/>
      <path class="o" d="M98 242V134L112 122L126 134V242ZM194 242V134L208 122L222 134V242Z"/>
      <path class="w" d="${each([112, 124, 136, 148, 160, 172, 184, 196, 208], (x) => arch(x, 6, 99, 111))}${each([138, 152, 168, 182], (x) => arch(x, 8, 134, 152))}${each([138, 152, 168, 182], (x) => arch(x, 8, 160, 178))}${arch(160, 22, 194, 240)}${each([60, 78, 242, 260], (x) => `${arch(x, 9, 164, 184)}${arch(x, 9, 200, 220)}`)}"/>
      <path class="l" d="M46 192H98M222 192H274M126 186H194M160 50C140 60 132 80 130 96M160 50C180 60 188 80 190 96M160 50V96"/>
      ${hagiaMinaret(22, 34)}${hagiaMinaret(298, 34)}`,
  },
  US: {
    name: "Statue of Liberty",
    art: `<path d="${box(84, 228, 152, 12)}${box(100, 218, 120, 10)}M112 218L118 176H202L208 218Z${box(112, 168, 96, 8)}"/>
      <path class="w" d="${each([134, 151, 168, 185], (x) => box(x - 4, 184, 8, 24))}"/>
      <path class="l" d="M100 228H220M112 176H208"/>
      <path d="M130 168C132 134 134 104 142 84Q148 72 160 72Q174 72 180 84C186 106 190 136 192 168Z"/>
      <path d="M142 90L118 34L128 30L158 76Z"/>
      <path d="M114 34L112 24H134L132 34ZM116 22Q112 10 124 -6Q136 10 130 22Z"/>
      <path d="M152 76V66Q148 60 149 50Q151 40 161 40Q171 40 173 50Q174 60 170 66V76Z"/>
      <path class="g" stroke-width="3" d="M147 44L134 38M150 39L141 27M156 36L152 21M163 35L165 20M170 38L179 26M174 44L188 37"/>
      <path class="g" stroke-width="4" d="M147 46Q161 38 175 46"/>
      <path class="o" d="M176 92L200 84L210 122L188 130Z"/>
      <path class="l" d="M184 98L198 93M187 106L201 101M150 92C146 120 146 144 142 166M160 96C162 120 156 146 156 166M172 100C176 126 170 146 172 166M180 134C182 146 182 156 184 166M144 96Q160 112 178 96"/>`,
  },
  VN: {
    name: "Golden Bridge",
    art: `<path opacity=".5" d="M0 240V214Q40 190 84 206Q124 180 160 198Q206 178 240 204Q284 188 320 212V240Z"/>
      ${mirror(giantHand)}
      <path class="l" stroke-width="16" style="stroke-width:16" d="M-4 118Q160 74 324 118"/>
      <path class="g" stroke-width="9" d="M-4 120Q160 76 324 120"/>
      <path class="g" stroke-width="2.5" d="M-4 102Q160 58 324 102${each([4, 24, 44, 64, 84, 104, 124, 144, 164, 184, 204, 224, 244, 264, 284, 304], (x) => { const y = 102 - 22 * (1 - ((x - 160) / 164) ** 2); return `M${x} ${y.toFixed(1)}v18`; })}"/>`,
  },
  ZA: {
    name: "Table Mountain",
    art: `<path opacity=".55" d="M0 240V168L22 128L36 104L60 140V240ZM262 240V140L292 116L306 132L320 158V240Z"/>
      <path class="o" d="M12 242L42 164L56 98L70 90H250L262 98L276 158L306 242Z"/>
      <path class="l" d="M55 108L84 102L116 110L160 102L204 110L236 102L265 110M48 136L84 128L128 138L172 128L216 138L272 132M78 138L70 188M106 136L108 180M138 140L130 192M166 132L172 186M196 138L190 190M224 140L230 184M250 138L256 188"/>
      <path opacity=".5" d="M44 80Q48 66 70 70Q84 54 110 62Q136 48 162 62Q190 50 212 64Q238 56 252 70Q274 68 276 82Q266 90 252 86H66Q50 90 44 80Z"/>
      <path class="o" d="M-2 242V220Q60 204 118 212Q190 200 250 212Q290 206 322 218V242Z"/>
      <path class="w" d="${each([[40, 16], [58, 10], [74, 18], [96, 12], [118, 20], [138, 12], [156, 22], [178, 14], [198, 18], [220, 10], [240, 16], [262, 12]], ([x, h]) => box(x, 236 - h, 9, h))}"/>`,
  },
};
