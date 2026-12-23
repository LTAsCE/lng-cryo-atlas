import './knowledge.css';
import { initFeedback } from './feedback.js';

/* ---------------------------------------------------------------------------
 * CRYO ATLAS · FIELD GUIDE
 * 把「720云导览」的实物观察点，与 LNG 罐车处置课件的安全知识，
 * 重新编排成可以向下阅读、可以点选的教学展陈。
 * 所有内容都是初稿级教学示意，不是实车图纸或现行操作规程。
 * ------------------------------------------------------------------------- */

const glyph = {
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  snow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M3.4 7l17.2 10M20.6 7 3.4 17M9 3.7l3 2 3-2M9 20.3l3-2 3 2M3.9 11.1l3.4-1.1-1.1-3.4M20.1 12.9l-3.4 1.1 1.1 3.4M20.1 11.1l-3.4-1.1 1.1-3.4M3.9 12.9l3.4 1.1-1.1 3.4" /></svg>',
  flame: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.4 2.5c.7 3.7-1.9 5.2-2.8 7.5-1.1-1-1.4-2.5-1.4-3.7C5.4 9.1 4 12.2 4 15.1a8 8 0 0 0 16 0c0-4.5-3-8.4-7.6-12.6Z"/><path d="M12.1 13.1c1.8 1.9 2.6 3.1 2.6 4.6a2.8 2.8 0 0 1-5.6 0c0-1.7 1.1-3 3-4.6Z"/></svg>',
  wind: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8.5h10.2c2.3 0 3.7-1.1 3.7-2.8a2.6 2.6 0 0 0-5.2 0M3 12.5h15.6c2 0 2.8 2.6 1.1 3.7-1.2.8-2.6.2-2.9-.8M3 16.5h8.4c2.6 0 3.2 3 .8 3.5"/></svg>',
  gauge: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.2 17.4a9 9 0 1 1 15.6 0M12 13.2l4.2-5.1"/><circle cx="12" cy="13" r="1.5"/><path d="M6 17.4h12"/></svg>',
  shield: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8 20 6v5.7c0 4.5-3.1 7.9-8 9.5-4.9-1.6-8-5-8-9.5V6l8-3.2Z"/><path d="m8.4 12.1 2.4 2.3 4.8-5"/></svg>',
  eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.4 12s3.5-6.5 9.6-6.5S21.6 12 21.6 12s-3.5 6.5-9.6 6.5S2.4 12 2.4 12Z"/><circle cx="12" cy="12" r="2.8"/></svg>',
  alert: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2 22 20H2L12 3.2Z"/><path d="M12 9.3v4.8"/><circle cx="12" cy="16.8" r=".7" fill="currentColor" stroke="none"/></svg>',
  info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 10.8v5.7"/><circle cx="12" cy="7.6" r=".8" fill="currentColor" stroke="none"/></svg>',
  chevron: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>',
  down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v17M6 14l6 6 6-6"/></svg>',
  drop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8s6.6 7 6.6 11.5a6.6 6.6 0 0 1-13.2 0C5.4 9.8 12 2.8 12 2.8Z"/></svg>',
  fireExt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7.5h8v13H8zM10 7.5V4.8h4v2.7M16 10h3.5c1.5 0 2.5 1.2 2.5 2.8v3.7c0 1.4-.8 2.5-2 2.5-1.3 0-2.1-1-2.1-2.5V10ZM9.4 3.8h5.2"/></svg>',
};

/* ------------------------------ 01 / 罐体剖面 ------------------------------ */

const tankParts = [
  {
    id: 'inner',
    num: '01',
    title: '承压内罐',
    en: 'INNER PRESSURE VESSEL',
    tag: '直接盛装 LNG',
    accent: '#73e8df',
    x: '37%',
    y: '39%',
    desc: '真正与 LNG 接触、并承担内压的容器。720云导览标注其材质为 304 不锈钢、可耐 −196℃ 低温。图中亮青色区域就是被剖开的内罐，它的两端为椭圆封头，不是普通水箱。',
    notes: ['304 不锈钢 · 720云标注', '耐低温至 −196℃'],
    hint: '先认亮青色内轮廓，再注意它外面还有一圈金色夹层与一层银灰外壳。',
  },
  {
    id: 'insulation',
    num: '02',
    title: '绝热保温层',
    en: 'VACUUM INSULATION',
    tag: '锁住冷量',
    accent: '#ffc46e',
    x: '62%',
    y: '23.5%',
    desc: '位于内罐与外罐之间。720云介绍它由铝箔与绝热纸复合而成，并配合高真空减少热传导、热辐射与对流。初稿把夹层画成金色点阵，只表达“保温屏障”的概念。',
    notes: ['铝箔 + 绝热纸 · 720云介绍', '真空多层绝热为常见原理'],
    hint: '它像一只巨大的保温杯夹层；绝热变差时，外壁可能异常结霜，罐内压力也会受影响。',
  },
  {
    id: 'outer',
    num: '03',
    title: '真空外罐',
    en: 'OUTER VACUUM SHELL',
    tag: '保护真空',
    accent: '#b7d9df',
    x: '90.5%',
    y: '50%',
    desc: '包在绝热层外面，为真空夹层提供密封与机械保护。720云导览标注外罐材料为 Q345R，并特别提示：外罐不耐低温，主要承装 LNG 和耐深冷的是内罐。',
    notes: ['Q345R · 720云标注', '外罐不耐低温'],
    hint: '不要把外层银灰壳体当作“装液体的罐壁”；真正与液体直接接触的是内罐。',
  },
  {
    id: 'burst',
    num: '04',
    title: '外罐防爆口',
    en: 'BURST RELIEF PORT',
    tag: '夹层泄压保护',
    accent: '#ff9a6c',
    x: '79%',
    y: '16.8%',
    desc: '720云说明：如果内罐或夹层内管路泄漏，夹层压力升高到一定值，外罐防爆口会被冲破泄压。它是被动的安全保护结构，不是日常放空口，也不是供人操作的阀门。',
    notes: ['夹层超压时泄放', '不得当作操作口'],
    hint: '看到夹层或真空异常，应联想到这只“保险丝”；现场不要触碰、敲击或堵塞该部位。',
  },
  {
    id: 'baffle',
    num: '05',
    title: '防波板',
    en: 'SURGE BAFFLES',
    tag: '抑制液体浪涌',
    accent: '#8fc2ff',
    x: '50%',
    y: '62%',
    desc: '沿罐体内部间隔布置。车辆起步、制动、转弯时，罐内液体可能前后涌动；防波板用于分隔液舱、抑制浪涌，帮助车辆更平稳地行驶。本图只画出几道简化隔板，真实数量与开孔并不这样排列。',
    notes: ['抑制液体晃荡 / 浪涌', '数量与位置因车型而异'],
    hint: '不要把防波板理解成“把罐体分成了互不相通的几个小罐”；简化图只强调其位置与作用。',
  },
];

const tankArt = `
<svg class="tank-art" viewBox="0 0 900 500" role="img" aria-labelledby="tankArtTitle tankArtDesc">
  <title id="tankArtTitle">LNG 槽罐车罐体双层结构原创剖面示意</title>
  <desc id="tankArtDesc">从外到内是真空外罐、金色绝热点阵表示的多层绝热层、承压内罐。内罐下半部为蓝色 LNG 液体，内部有防波板，顶部有夹层防爆口。</desc>
  <defs>
    <radialGradient id="tankHalo" cx="50%" cy="48%" r="60%">
      <stop offset="0%" stop-color="#197b82" stop-opacity=".36"/>
      <stop offset="100%" stop-color="#07151b" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="tankShell" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#c4d9d9"/>
      <stop offset="22%" stop-color="#6f8e96"/>
      <stop offset="60%" stop-color="#3a5965"/>
      <stop offset="100%" stop-color="#203b46"/>
    </linearGradient>
    <linearGradient id="tankInnerGas" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1a5966"/>
      <stop offset="100%" stop-color="#0b2f3d"/>
    </linearGradient>
    <linearGradient id="tankLiquid" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#39d8da"/>
      <stop offset="38%" stop-color="#22aec8"/>
      <stop offset="100%" stop-color="#1767a4"/>
    </linearGradient>
    <linearGradient id="tankLiquidGlow" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#a3fff1" stop-opacity=".42"/>
      <stop offset="100%" stop-color="#38d7df" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="tankBurst" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffd7a0"/>
      <stop offset="100%" stop-color="#d57c3f"/>
    </linearGradient>
    <pattern id="tankWeave" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(26)">
      <rect width="16" height="16" fill="#152d35"/>
      <path d="M0 2.2H16M0 10.2H16" stroke="#f4b766" stroke-opacity=".42" stroke-width="1.4"/>
      <circle cx="5" cy="6.2" r="1.1" fill="#ffd89a" fill-opacity=".55"/>
      <circle cx="13" cy="14.2" r="1.1" fill="#ffd89a" fill-opacity=".38"/>
    </pattern>
    <pattern id="tankGrid" width="44" height="44" patternUnits="userSpaceOnUse">
      <path d="M44 0H0V44" fill="none" stroke="#7ac7cc" stroke-opacity=".075"/>
    </pattern>
    <clipPath id="tankInnerClip">
      <rect x="110" y="134" width="680" height="232" rx="116"/>
    </clipPath>
  </defs>

  <!-- quiet technical backdrop -->
  <rect x="0" y="0" width="900" height="500" fill="url(#tankGrid)" opacity=".62"/>
  <ellipse cx="450" cy="255" rx="404" ry="214" fill="url(#tankHalo)"/>

  <!-- skid and saddles -->
  <ellipse cx="452" cy="453" rx="318" ry="20" fill="#01090d" opacity=".66"/>
  <path d="M230 390h94l20 56h-128Z" fill="#102b35" stroke="#315663" stroke-width="1.5"/>
  <path d="M578 390h94l14 56h-128Z" fill="#102b35" stroke="#315663" stroke-width="1.5"/>
  <path d="M176 447h508v13H176z" fill="#183744" stroke="#386271" stroke-width="1.5"/>
  <path d="M280 447v13M684 447v13M376 447v13M568 447v13" stroke="#4b7c89" stroke-width="3" opacity=".52"/>

  <!-- outer vacuum shell -->
  <rect x="64" y="98" width="772" height="304" rx="152" fill="#0a1f28" stroke="#a9cbd0" stroke-opacity=".28" stroke-width="12"/>
  <rect x="72" y="106" width="756" height="288" rx="143" fill="url(#tankShell)" stroke="#d4eeee" stroke-opacity=".67" stroke-width="2.4"/>
  <!-- insulation annulus -->
  <rect x="86" y="120" width="728" height="260" rx="131" fill="url(#tankWeave)" stroke="#ffd793" stroke-opacity=".54" stroke-width="1.5"/>

  <!-- inner pressure vessel -->
  <rect x="110" y="134" width="680" height="232" rx="116" fill="#0b2731" stroke="#8debe5" stroke-width="2.6"/>
  <g clip-path="url(#tankInnerClip)">
    <rect x="110" y="134" width="680" height="232" fill="url(#tankInnerGas)"/>
    <text x="143" y="223" font-size="47" font-weight="800" letter-spacing="4" fill="#7ee0de" fill-opacity=".21">LNG</text>
    <text x="146" y="245" font-size="9" font-weight="600" letter-spacing="3.3" fill="#a8ece9" fill-opacity=".42">LIQUEFIED NATURAL GAS</text>

    <!-- liquid level -->
    <rect x="110" y="262" width="680" height="112" fill="url(#tankLiquid)" opacity=".94"/>
    <rect x="110" y="262" width="680" height="48" fill="url(#tankLiquidGlow)"/>
    <path d="M108 266C160 250 187 275 242 266S331 250 386 264S471 275 530 263S624 250 681 266S752 272 792 261V276H108Z" fill="#8ef4ec" fill-opacity=".3"/>
    <path d="M110 267C160 251 187 276 242 267S331 251 386 265S471 276 530 264S624 251 681 267S752 273 790 262" fill="none" stroke="#bffdf4" stroke-width="2.1" stroke-opacity=".84"/>

    <!-- baffles -->
    <g fill="#c2f8f2" fill-opacity=".16" stroke="#c9fffa" stroke-opacity=".55" stroke-width="1.4">
      <rect x="282" y="141" width="7" height="218" rx="3.5"/>
      <rect x="442" y="141" width="7" height="218" rx="3.5"/>
      <rect x="602" y="141" width="7" height="218" rx="3.5"/>
    </g>
    <path d="M292 148v205M452 148v205M612 148v205" stroke="#aef5ef" stroke-opacity=".2" stroke-dasharray="3 8" stroke-width="5"/>

    <!-- tiny suspended droplets -->
    <g fill="#9df8f1">
      <circle cx="189" cy="191" r="2.2" opacity=".55"/><circle cx="217" cy="207" r="1.4" opacity=".36"/>
      <circle cx="395" cy="183" r="1.8" opacity=".46"/><circle cx="526" cy="207" r="1.3" opacity=".42"/>
      <circle cx="672" cy="186" r="2.1" opacity=".46"/><circle cx="721" cy="207" r="1.3" opacity=".36"/>
      <circle cx="166" cy="325" r="2.4" opacity=".38"/><circle cx="355" cy="337" r="1.6" opacity=".34"/><circle cx="543" cy="320" r="2.1" opacity=".31"/>
    </g>

    <!-- cool inner highlight along top -->
    <rect x="110" y="134" width="680" height="232" rx="116" fill="none" stroke="#e7ffff" stroke-opacity=".18" stroke-width="8"/>
  </g>
  <rect x="110" y="134" width="680" height="232" rx="116" fill="none" stroke="#b4f5ef" stroke-opacity=".8" stroke-width="2.3"/>

  <!-- outer-shell burst relief hatch -->
  <g>
    <path d="M678 100Q678 80 704 78Q732 79 738 100" fill="#254651" stroke="#a9cbd0" stroke-opacity=".78" stroke-width="1.8"/>
    <rect x="695" y="73" width="34" height="16" rx="6.5" fill="url(#tankBurst)" stroke="#ffe1ae" stroke-width="1.2"/>
    <path d="M703 80h18M712 77v8" stroke="#76431f" stroke-width="1.5" stroke-linecap="round" opacity=".65"/>
    <path d="M684 99h58" stroke="#ffd28d" stroke-width="2.4" stroke-linecap="round" opacity=".76"/>
  </g>

  <!-- front outline and labels -->
  <rect x="64" y="98" width="772" height="304" rx="152" fill="none" stroke="#d6eef0" stroke-opacity=".35" stroke-width="1.2"/>
  <g fill="#a9cbd0" font-size="10" letter-spacing="2.2" opacity=".62" font-weight="600">
    <text x="76" y="469">CRYO ATLAS / TANK CUTAWAY</text>
    <text x="747" y="469" text-anchor="end">NOT TO SCALE</text>
  </g>
</svg>`;

/* ------------------------------ 02 / 操作箱系统 ----------------------------- */

const systems = [
  {
    id: 'liquid',
    no: '01',
    label: '液相管路',
    en: 'LIQUID LINE',
    accent: '#73e8df',
    tagline: '装卸液的主角。上进液从顶部喷淋，下进液从底部进入，两条支路改变的是同一罐液体的“入罐方式”。',
    source: '720云 · 操作箱结构 / 液相管路结构',
    route: ['液相接口', '截止阀', '上进液 / 下进液', '内罐'],
    devices: [
      { name: '上进液管路', desc: '液体进入内罐上部并以喷淋方式散开。720云讲解：罐内气相温度高、压力大，影响充装速度时，上进液可帮助降低气相温度与压力。' },
      { name: '下进液管路', desc: '液体从罐体下部进入。720云讲解：当罐内 LNG 温度较低，或罐内液位较低时，下进液装车过程更平稳。' },
      { name: '上进液单向阀', desc: '安装在上进液管路上，只允许流体按既定方向通过，防止液体倒流。' },
      { name: '上 / 下进液截止阀', desc: '手动开闭对应的进液支路。它们是工艺管路的一部分，不是供参观者操作的手轮。' },
      { name: '液相紧急切断阀', desc: '装在液相主管上，由气动系统控制，具备断气关阀与手动应急关闭的设计；具体见“紧急切断”。' },
    ],
    tip: '同样是“装液”，上进液和下进液的效果并不相同；选哪一种取决于罐内温度、压力、液位等条件，由作业规程决定。',
  },
  {
    id: 'boost',
    no: '02',
    label: '增压回路',
    en: 'PRESSURE BUILD CIRCUIT',
    accent: '#ffc46e',
    tagline: '不是把泵塞进罐里，而是请一小股液体“出去晒晒太阳”，汽化后回到气相空间，把罐内压力抬起来。',
    source: '720云 · 增压管路结构',
    route: ['罐底液相', '增压截止阀', '换热器 / 汽化器', '气相返回罐内'],
    devices: [
      { name: '增压管路', desc: '与罐底液相部分相连，把少量 LNG 从罐内引出，送往汽化器（换热器）。' },
      { name: '增压管路截止阀', desc: '手动控制增压支路的开启与关闭，决定是否让液体进入增压回路。' },
      { name: '汽化器 / 换热器', desc: '液态 LNG 在这里吸收外界热量并汽化。本页原理图用于说明增压回路的“液相取出—吸热气化—气相返回”思路；上方参考 CAD 临展模型未单独标注汽化器，实车位置与型式以厂家资料为准。' },
      { name: '增压紧急切断阀', desc: '位于增压管路上的气动紧急切断阀，受切断操作系统控制；它与液相、气相紧急切断阀共同构成三道切断。' },
    ],
    tip: '为什么增压能帮助卸液？因为罐内压力升高后，罐内与接收端之间的压差增大，液体才更顺畅地经液相管流出。压力过高时，保护系统与规程会介入。',
  },
  {
    id: 'gas',
    no: '03',
    label: '气相与安全',
    en: 'VAPOUR & RELIEF',
    accent: '#a8bdff',
    tagline: '罐内上方的气相通向回气与放空；两只安全阀并联在气相干线上，是超压保护的关键角色。',
    source: '720云 · 气相管路结构',
    route: ['气相空间', '气相截止阀', '回气 / 手动放空', '阻火器'],
    devices: [
      { name: '气相管路', desc: '与罐内气相空间相连。装车时用于回气，卸液时把罐内气体送回接收系统，也用于余气回收或安全排放。' },
      { name: '手动放空阀', desc: '720云说明：罐内气相压力过大时，用放空阀泄放。若涉及放空燃烧，排放管末端还设有阻火器以防回火。' },
      { name: '组合式安全阀', desc: '气相管路上两只并联的安全阀。720云给出的该型示例为：开启约 0.70 MPa、回座约 0.65 MPa。该数值仅来自公开导览，不是本页给出的实车整定值。' },
      { name: '三通切换手柄', desc: '可用球阀手柄单独隔离一侧安全阀以便检修，或切换至另一只待用。切换状态与允许操作必须按该车说明书确认。' },
      { name: '放空管道阻火器', desc: '安装在放空管末端，用于阻止外部火焰沿管道向罐内回窜。它不是可以随便拆卸或堵住的零件。' },
    ],
    tip: '安全阀起跳是“罐内压力已升高”的结果信号，不是普通泄漏点。看到顶部喷白或听到嘶鸣，应先远离并报警，而不是靠近堵、关或冲水。',
  },
  {
    id: 'cutoff',
    no: '04',
    label: '紧急切断',
    en: 'EMERGENCY SHUT-OFF',
    accent: '#ff9b7a',
    tagline: '“断气关阀”是这套气动系统的关键词：车载气瓶提供压力，一旦操作总阀切断气路，三条关键管路上的执行阀关闭。',
    source: '720云 · 气动紧急切断阀 / 操作箱结构',
    route: ['车载气瓶', '切断阀总阀', '执行机构失压', '阀瓣关闭'],
    devices: [
      { name: '气动紧急切断阀', desc: '通过压力气管与挂车气瓶相连，采用断气关阀逻辑。正常行车时处于关闭状态，装卸作业时由气动或手动方式打开。' },
      { name: '切断阀操作系统', desc: '与车载气瓶相连。触发后，控制系统压力管路断气，液相、增压、气相管路的紧急切断阀自动关闭。' },
      { name: '紧急切断阀总阀', desc: '罐车腰部左右两侧各设一个总阀；720云说明操作任一总阀均可同时关闭三条管路的紧急切断阀。对消防人员而言，先找到它的位置很重要。' },
      { name: '顶部手轮 / 易熔塞', desc: '气动失效时，可由阀顶手轮进行手动关闭；部分切断阀设易熔塞，受热到一定温度后熔化并触发关闭。不同车型结构需以实车为准。' },
    ],
    tip: '紧急切断不是“所有泄漏的万能开关”：它只能隔离对应管路，不能修复阀门内漏，更不能代替现场警戒、止漏或灭火。事故现场应由专业人员按预案操作。',
  },
  {
    id: 'instruments',
    no: '05',
    label: '仪表与辅助',
    en: 'INSTRUMENTS & AUXILIARY',
    accent: '#b8ee8f',
    tagline: '在操作箱里，除了管路还有一组“会说话”的小装置：压力、液位、真空、驻车与残余气体放空。',
    source: '720云 · 操作箱结构 / 压力表液位计',
    route: ['看压力', '看液位', '察真空', '知驻车'],
    devices: [
      { name: '压力表', desc: '显示罐内或其测点的压力。行驶、静止、日晒、充装或泄漏都会影响读数，必须结合工况和温度判读，不能只盯一个数字。' },
      { name: '液位计与阀门组', desc: '由液位计、上管气相截止阀、下管液相截止阀及平衡阀组成。720云讲解该型正常工作时上下截止阀开、平衡阀关；打开平衡阀时液位计显示近似为零，用于校验或保护。' },
      { name: '真空阀', desc: '用于年检或测量内罐与外罐夹层之间的真空度。720云特别提示：平时严禁随意打开。若外壁大面积结霜，应警惕真空绝热失效。' },
      { name: '断气刹装置', desc: '720云介绍：操作箱箱门打开时断气刹启动，车辆处于驻车制动状态；箱门关闭后解除。事故处置时要知道车辆处于什么制动状态，避免车辆意外移动。' },
      { name: '各管路放空阀', desc: '装卸液结束后，用于放空液相、增压或气相管路中的残余气体。放空操作只属于经过授权的作业人员，现场不要自行尝试。' },
    ],
    tip: '仪表是观察窗口，不是自动驾驶仪。初稿只解释读数背后的物理量；哪些阀常开、哪些阀常闭，各车型并不完全相同。',
  },
];

function systemPanel(s) {
  return `
    <div class="system-panel__top">
      <div>
        <div class="system-panel__eyebrow">${s.no} / 05 <span>·</span> ${s.en}</div>
        <h3>${s.label}</h3>
        <p>${s.tagline}</p>
      </div>
      <div class="system-panel__source"><span>REFERENCE</span>${s.source}</div>
    </div>
    <div class="route" aria-label="${s.label}的讲解路线">
      <span class="route__caption">讲解路线</span>
      ${s.route.map((r, i) => `${i ? '<span class="route__arrow" aria-hidden="true">→</span>' : ''}<span class="route__node">${r}</span>`).join('')}
    </div>
    <div class="devices-grid">
      ${s.devices.map((d, i) => `
        <article class="device">
          <span class="device__no">${String(i + 1).padStart(2, '0')}</span>
          <div><h4>${d.name}</h4><p>${d.desc}</p></div>
        </article>`).join('')}
    </div>
    <div class="system-panel__tip"><span class="tip-mark">NOTE</span><p>${s.tip}</p></div>`;
}

/* ------------------------------ 03 / 工艺演示 ------------------------------- */

const processes = [
  {
    id: 'load',
    label: '装车',
    en: 'LOADING',
    accent: '#73e8df',
    title: '把液相送进罐里，气相同时要有去处。',
    summary: '装车的核心是让液体顺畅进入内罐，同时处理罐内原有气体。上进液与下进液两种方式，适用于不同的温度、压力与液位条件。',
    principle: '认清液相进路，也要给气相留好回路。',
    note: '上进液、下进液的条件来自 720云对某型槽车的讲解；实车以工艺文件和操作规程为准。',
    steps: [
      { glyph: '接', title: '管路连接', text: '槽车液相口与储配站装车系统连接；气相管接回接收系统。装卸前的介质确认、置换、静电接地等由专业作业程序管理。' },
      { glyph: '上', title: '上进液 · 喷淋', text: '液体由内罐上部的上进液管进入，以喷淋方式与罐内气相接触。720云介绍：这种方式可帮助降低气相温度与压力，适用罐内温度偏高时。' },
      { glyph: '下', title: '下进液 · 平稳', text: '液体从内罐底部进入。720云介绍：当罐内液温较低或液位较低时，下进液比上进液更平稳，具体选择由装车工艺决定。' },
      { glyph: '停', title: '到位 · 隔离', text: '到额定重量或规定液位后停止进液。随后按规程完成关阀、泄压隔离、拆管、装回盲板等收尾，防止残液余压伤人。' },
    ],
  },
  {
    id: 'unload',
    label: '卸车',
    en: 'UNLOADING',
    accent: '#8fbcff',
    title: '液体能出来，靠的是压差，而不是重力。',
    summary: '卸液时，罐内液体经液相管流向接收端，气相通路负责回气平衡。随着液体减少，罐内压力降低，需要增压回路补压才能维持卸液。',
    principle: '液位在下降，压力也得“托一把”。',
    note: '初稿不展示开阀顺序、整定值或现场卸液操作；不同工艺的泵、压缩机或自增压方案也不同。',
    steps: [
      { glyph: '通', title: '液相与气相就位', text: '液相管经卸液支路去接收端，槽车气相经气相管、紧急切断阀、回气支路接向接收系统或回气处理设施，为卸液建立压力平衡通道。' },
      { glyph: '出', title: '液相出罐', text: '当罐内压力高于接收端时，LNG 经底部液相管、液相紧急切断阀和液相接口流出。压差越大，流动的动力通常越充分。' },
      { glyph: '补', title: '增压补压', text: '液位降低、罐内压力下降后，部分 LNG 经增压回路引出，在汽化器（换热器）中吸热气化，再返回罐内气相空间，让压力重新升高。' },
      { glyph: '收', title: '停机 · 泄压隔离', text: '卸液完成后停止增压与出液，按规程关闭相关阀门，泄放残余压力，拆除连接管路并装好法兰盲板，确认现场无泄漏。' },
    ],
  },
  {
    id: 'boost',
    label: '增压原理',
    en: 'PRESSURE BUILD',
    accent: '#ffc46e',
    title: '用一小股液体，把整个罐的“底气”抬起来。',
    summary: '低温液体在换热器中吸收外界热量，变成体积更大的气体回到罐内。气多了、温度上来了，气液平衡改变，罐内压力随之上升。',
    principle: '引液 → 汽化 → 回气相空间 → 增压。',
    note: '动画式连线只解释热力过程；真实增压回路的阀门、启停条件与保护逻辑必须查该车说明书。',
    steps: [
      { glyph: '取', title: '从罐底取液', text: '增压管路与罐底液相部分相连。打开对应支路后，少量液态 LNG 从罐内引出，进入汽化器。' },
      { glyph: '热', title: '吸热 · 汽化', text: 'LNG 在带翅片的空温式汽化器或换热器内吸收环境热量，由液态变成气态。这个过程中，外界热量被“搬运”进了罐内。' },
      { glyph: '回', title: '气相返罐', text: '气化后的天然气回到罐内上方的气相空间。蒸发使气相分子数量增加，在密闭罐内推动压力上升。' },
      { glyph: '推', title: '升压 · 压出液体', text: '罐内压力升高后，与接收端形成更大的压差，液相更容易经出液管排出。压力过高时停止增压，安全阀等保护装置防止超压。' },
    ],
  },
];

/* ------------------------------ 04 / 消防处置 ------------------------------- */

const incidents = [
  {
    id: 'fire',
    no: '01',
    short: '火灾受热',
    label: '火焰炙烤',
    tag: '高危 · 火场',
    accent: '#ff8a64',
    glyph: '火',
    title: '火灾 / 火焰炙烤',
    subtitle: '先分辨“烧的是什么”，再决定灭哪里。',
    signs: [
      '阀门、法兰、管路或罐顶放空口出现喷射火；轮胎、驾驶室或其他外部可燃物在燃烧。',
      '罐体可能被外围明火持续烘烤，安全阀嘶鸣、放空口火焰变大，甚至出现异常变色等严重征兆（只能在安全距离外观察）。',
      '还要留意：火焰附近是否有未点燃的泄漏？风向是否把蒸气云吹向救援阵地或保护对象？',
    ],
    risks: [
      '火焰直接加热罐内介质，LNG 蒸发加剧、罐内压力快速上升，安全阀起跳后可能形成更大的火焰。',
      '罐体金属在高温或火焰冲刷下强度下降；极端情况下可能出现沸腾液体扩展蒸气爆炸（BLEVE）的严重风险。',
      '已经点燃的泄漏气体在“火焰”形式下消耗；如果尚未控制泄漏源就把它熄灭，未燃蒸气可能与空气混合，遇到火源发生蒸气云爆炸。',
    ],
    actions: [
      '坚持上风向、安全距离，优先报告、警戒、疏散与持续侦检。现场指挥员根据风向、火势、罐体状态选择阵地，远离罐体封头轴线、低洼处及可能喷射方向。',
      '按课件观点：由外部可燃物引起的火灾（如轮胎火）要积极扑救并冷却邻近金属部位，阻止其继续烘烤罐体；对已点燃的泄漏气体，则要审慎权衡“灭火”与“维持受控燃烧”。',
      '在专业指挥下，对需要保护的罐体、邻近设备与疏散路线部署远程水幕 / 雾状水冷却或稀释；严禁直流水直接冲击罐体、管线、安全阀及结霜部位。冷却不均匀或突然局部骤冷也可能带来风险。',
    ],
    caution: '不要擅自熄灭已被点燃的泄漏气体；不要靠近、堵漏、开关阀门；不要盲目向安全阀或结霜面射水。火灾处置必须由专业指挥员决策。',
  },
  {
    id: 'calm',
    no: '02',
    short: '看似平静',
    label: '无泄漏迹象',
    tag: '外静 · 内未必稳',
    accent: '#a9d5d8',
    glyph: '察',
    title: '无泄漏、无霜冻',
    subtitle: '外观安静，不代表可以放松。',
    signs: [
      '罐体与管路外观无明显结霜、白雾或液体泄漏，现场听不到异常泄放声。',
      '可燃气体检测尚无异常，压力 / 液位读数可能看起来稳定。',
      '事故诱因可能是碰撞、翻车、长时间暴晒、异常操作等，损伤不一定立刻表现为外漏。',
    ],
    risks: [
      '夹层真空失效、内罐损伤、安全附件卡滞或管路内漏可能暂时“看不见”。',
      '车辆移动、人员触碰、附近火源或温度变化，都可能打破表面平静。',
      '这类事故现场可能出现围观群众、滞留人员与车辆，需防止无关人员进入危险区。',
    ],
    actions: [
      '保持上风向、安全距离，设置警戒并持续观察罐体压力、外观、声音、气体检测数值与液位变化。',
      '从车主、驾驶 / 押运人员处核实介质、车辆状态、碰撞部位、行驶与停车条件；由专业技术人员评估是否有异常。',
      '提醒现场人员禁止烟火、静电、拍打、碰撞和擅自操阀；未经评估不得移动车辆或拆解罐体、管路、安全附件。',
    ],
    caution: '课件强调：即使罐体无泄漏、无霜冻，也不要向罐体、管线、安全阀部位射水。“看起来没事”不是解除警戒的理由。',
  },
  {
    id: 'frost',
    no: '03',
    short: '外壁结霜',
    label: '异常结霜',
    tag: '警惕真空失效',
    accent: '#8ce4ed',
    glyph: '霜',
    title: '外壁异常结霜 / 结冰',
    subtitle: '可能不是天冷，而是真空绝热“漏了气”。',
    signs: [
      '外罐局部或大面积出现异常结霜、结冰、冒冷雾。720云指出：外罐上大面积结霜或日蒸发率异常增大，应检查维修。',
      '结霜可能集中在管路穿舱、焊缝或外壁某一区域；也可能整体“冒汗”。',
      '可能伴随夹层真空度下降、罐内压力升高、安全阀起跳或不正常泄放。',
    ],
    risks: [
      '夹层绝热失效后，外界热量大量传入，LNG 蒸发加剧，罐内压力迅速上升；持续升压可能导致安全附件动作或低温泄漏。',
      '若结霜源于内罐或夹层内管路泄漏，低温液体可能进入夹层，带来内罐损伤、外罐低温和压力异常。',
      '向结霜部位射水会迅速结冰；直流水冲击也可能损伤脆冷材料，并妨碍后续判断。',
    ],
    actions: [
      '上风向、远距离观察和侦检，扩大警戒并疏散周边人员，消除所有点火源。',
      '持续记录结霜范围、罐体压力、安全阀是否起跳及可燃气体读数；由专业人员研判真空、内漏与超压程度。',
      '按预案设置雾状水幕保护周边，由专业队伍决定后续泄压、倒罐或转运方案；对接触极低温设备者做好防冻伤防护。',
    ],
    caution: '严禁向结霜面、罐体局部射水；严禁敲击、铲刮冰层或触碰低温金属。判断为真空失效或内漏时，应尽快请专业力量处置。',
  },
  {
    id: 'overturn',
    no: '04',
    short: '倾翻倒置',
    label: '碰撞倾翻',
    tag: '结构 · 姿态风险',
    accent: '#ffb976',
    glyph: '倾',
    title: '碰撞、翻车、倒置',
    subtitle: '罐换了个姿势，安全附件的逻辑也可能改变。',
    signs: [
      '车辆翻倒、倾斜、坠落或受撞击；罐体、管路、支腿、护栏可能变形；轮胎脱落、底盘受损。',
      '可能有液体或蒸气泄漏、人员被困、燃油泄漏、交通受阻或二次碰撞风险。',
      '仪表、阀门、安全阀可能受力、被遮盖或处于异常位置。',
    ],
    risks: [
      '罐体受机械冲击可能损伤内罐或夹层，真空丧失后压力升高；变形阀门、管线可能产生低温喷漏。',
      '倾翻、倒置后，液相 / 气相管路与安全阀的接触介质改变，可能出现异常排液、附件失效或翻滚（rollover）等风险。',
      '盲目拖拽、扶正、切割或吊装会产生火花、静电、二次撞击；泄漏蒸气云遇火可爆燃。',
    ],
    actions: [
      '迅速在上风向划定警戒，报告并调集专业技术力量；持续侦检、关注被困人员和周边火源，防止二次事故。',
      '课件观点：倾翻槽车需在专业人员指导下排压，并在罐体周围预先部署水雾保护，减少火灾爆炸风险。',
      '由专业团队评估稳定、倒罐、吊装与转运方案；全过程监测压力、可燃气体和罐体外观，严格控制点火源。',
    ],
    caution: '严禁擅自放空、点火、切割、拖拽或扶正；不要贸然靠近罐体，不要站在封头两侧、罐体轴线延长线与下风向低洼处。',
  },
  {
    id: 'relief',
    no: '05',
    short: '安全阀起跳',
    label: '泄放喷白',
    tag: '超压信号 · 蒸气云',
    accent: '#ffd478',
    glyph: '放',
    title: '安全阀泄漏 / 起跳 / 放空',
    subtitle: '看到的是“泄放”，背后的原因可能是超压。',
    signs: [
      '罐顶安全阀、放空管有气体或白色冷雾喷出，可能伴有明显嘶鸣、喷射声，以及阀门周围结霜。',
      '压力表读数升高；若安全阀或管路已冻结，可能持续不能回座或无法正常泄放。',
      '有风时，低温气体与可燃蒸气云会向下风向漂移并逐渐稀释、升温、上浮。',
    ],
    risks: [
      '若仅是超压后正常起跳，说明罐内已达保护动作压力；应警惕继续升压的原因。',
      '若阀门泄漏、卡滞或冻结，持续排放会形成下风向可燃蒸气云，遇到火源可回燃、喷射火或蒸气云爆炸。',
      '接近排放口有低温冻伤、窒息、喷射伤害和被气流卷倒风险；站在下风向可能被白雾包围。',
    ],
    actions: [
      '从上风向远端观察、监测，扩大警戒，消除点火源，第一时间报告汽车罐车类型、介质、罐压、泄放位置与风向。',
      '由专业人员判断是正常起跳、阀门泄漏还是冻结卡滞；不要自行关闭、启闭、拆解或敲击安全阀及切换手柄。',
      '疏散下风向人员，必要时由专业力量设置雾状水幕隔离稀释可燃蒸气云，并做好灭火救援准备；周围人员不得使用非防爆电气设备。',
    ],
    caution: '不要靠近排气口、不要用直流水冲击白雾或安全阀、不要试图堵漏或点火；不要因想“止住气体”而关闭超压保护通路。',
  },
  {
    id: 'piping',
    no: '06',
    short: '管线阀门漏',
    label: '后操作箱 / 管路',
    tag: '低温 · 喷射 · 扩散',
    accent: '#ffae8c',
    glyph: '漏',
    title: '管线、阀门、法兰泄漏',
    subtitle: '液相泄漏更冷，气相泄漏更易扩散。',
    signs: [
      '操作箱内部、罐底管路、汽化器连接处出现白雾、结霜、液滴或喷射声；可能有低温“白烟”从箱门缝隙外溢。',
      '法兰、阀杆、温度变化大的接头、焊缝或软管连接处是重点关注部位。',
      '液相泄漏常形成贴地扩散的冷重气云并夹带液滴；气相泄漏更容易随风扩散。',
    ],
    risks: [
      'LNG 极低温可造成严重冻伤；低温金属韧性下降，阀门或法兰可能进一步开裂。',
      '液体与冷蒸气形成可燃混合物，在受限空间、低洼处或下风向聚集；点火源可引发燃烧爆炸。',
      '错误操作错误阀门会让其他管路带压泄漏、残液飞溅或增压回路异常；不能只看“哪个阀在响”就动手。',
    ],
    actions: [
      '选择上风向，避开喷射方向和液流路径；扩大警戒、消除点火源，使用防爆 / 本安仪器并做好低温防护。',
      '持续侦检浓度与风向变化，尽量从远距离确定泄漏位置、相态与规模；设立水幕或雾状水稀释保护时，应避免直流水直接冲击泄漏点和低温液体。',
      '由专业救援人员按预案实施堵漏、关断、倒液或控烧等措施，并持续评估罐内压力、真空与二次泄漏风险。',
    ],
    caution: '严禁盲目开关阀门、拆卸法兰、敲击冻结部件；不要向泄漏口或结霜区域射水，不要进入低洼受限空间，不要触摸或收集泄漏的低温液体。',
  },
  {
    id: 'pressure',
    no: '07',
    short: '异常超压',
    label: '压力异常升高',
    tag: '保护屏障承压',
    accent: '#ff9c6e',
    glyph: '压',
    title: '罐内异常超压 / 真空恶化',
    subtitle: '安全阀也许已经起跳，但“保护”不等于“安全”。',
    signs: [
      '压力表读数异常升高，安全阀持续或反复起跳，放空管出现持续喷白 / 喷气或嘶鸣。',
      '外罐异常结霜、冒汗或日蒸发率增大，可能提示真空绝热下降；夹层压力升高还可能使外罐防爆口动作。',
      '伴随长时间日晒、火焰烘烤、碰撞损伤、充装过量或管路误操作等背景。',
    ],
    risks: [
      '内罐压力继续上升，安全阀排量可能不足以抵消升压，最终威胁内罐完整性。',
      '持续泄放可燃气体与水汽混合，遇静电、明火、非防爆电气火花可能引燃或爆炸。',
      '真空失效往往使外界热量不断进入，升压与液面变化可能形成恶性循环；未经评估的降温、排液或放空都可能带来新风险。',
    ],
    actions: [
      '扩大警戒，观测风向并持续在上风向用本安型仪器侦检；禁止一切火源、静电、使用非防爆电器和无关车辆进入。',
      '立即报告罐内压力、温度、液位、安全阀状态、真空异常迹象，由专业技术团队研判原因和危险性。',
      '由专业指挥员决定远程雾状水幕保护、人员疏散和后续泄压 / 倒罐方案实施；全过程监视压力与罐体状态，预留紧急避险路线。',
    ],
    caution: '严禁盲目开启放空阀、喷水冷却或点火；尤其不要向安全阀、放空口、结霜部位及罐体射水；不得擅自排放或移动车辆。',
  },
];

function incidentPanel(inc) {
  return `
    <div class="incident-panel__head">
      <div class="incident-panel__seal" aria-hidden="true">${inc.glyph}</div>
      <div>
        <div class="incident-panel__meta"><span class="incident-panel__no">${inc.no} / 07</span><span class="incident-panel__tag">${inc.tag}</span></div>
        <h3>${inc.title}</h3>
        <p class="incident-panel__sub">${inc.subtitle}</p>
      </div>
    </div>
    <div class="incident-panel__grid">
      <section class="incident-col incident-col--signs">
        <h4><span class="incident-col__icon">${glyph.eye}</span>现场可能看到</h4>
        <ul>${inc.signs.map(t => `<li>${t}</li>`).join('')}</ul>
      </section>
      <section class="incident-col incident-col--risks">
        <h4><span class="incident-col__icon">${glyph.alert}</span>主要风险</h4>
        <ul>${inc.risks.map(t => `<li>${t}</li>`).join('')}</ul>
      </section>
      <section class="incident-col incident-col--actions">
        <h4><span class="incident-col__icon">${glyph.shield}</span>处置关注点 <small>教学整理</small></h4>
        <ul>${inc.actions.map(t => `<li>${t}</li>`).join('')}</ul>
      </section>
    </div>
    <div class="incident-panel__caution">
      <span class="incident-panel__caution-icon">${glyph.alert}</span>
      <div><b>特别提醒 · 不要做</b><p>${inc.caution}</p></div>
    </div>`;
}

const hazards = [
  { icon: glyph.snow, className: 'cold', title: '极低温', en: 'CRYOGENIC', text: 'LNG 常压沸点约 −162℃。泄漏液体和深冷金属可造成严重冻伤；普通钢材在低温下韧性下降，可能变脆。' },
  { icon: glyph.flame, className: 'flammable', title: '易燃易爆', en: 'FLAMMABLE', text: '天然气是易燃气体。泄漏后与空气混合，达到一定浓度范围遇点火源即可燃烧或爆炸；蒸气云扩散范围受风向、地形与障碍物影响。' },
  { icon: glyph.wind, className: 'cloud', title: '冷重气云 · 先重后轻', en: 'HEAVY COLD VAPOUR', text: '刚泄漏的低温蒸气夹带液滴，比周围空气重，容易沿地面、沟渠、低洼处扩散；吸热升温后又趋于上浮。白雾只是凝结水汽的可视信号，不等于可燃气体的边界。' },
  { icon: glyph.gauge, className: 'boil', title: '蒸发 · 超压', en: 'BOIL-OFF & OVERPRESSURE', text: '外界热量传入会让 LNG 不断蒸发。火焰烘烤或真空绝热失效时，罐内压力会迅速升高；安全阀起跳、翻滚或罐体完整性受威胁都是必须警惕的升级信号。' },
];

const basics = [
  { no: '01', title: '上风 · 地势较高 · 留退路', en: 'POSITION', text: '救援力量尽量选择上风或侧上风、相对安全的位置接近与指挥，避开下风向低洼处、低温白雾区和可能的喷射轴线。第一时间向指挥中心报告现场基本信息。' },
  { no: '02', title: '警戒 · 疏散 · 管住火源', en: 'ISOLATE', text: '在专业评估基础上划定警戒区、疏导周边人员与车辆；消除明火、火花、静电、非防爆电气等点火源。警惕围观、拍照、吸烟等“小动作”带来大风险。' },
  { no: '03', title: '侦检 · 防护 · 持续观察', en: 'DETECT', text: '使用可燃气体检测仪、热成像等手段从上风安全位置持续观察；进入危险区域的人员须按现场等级做好低温、防冻伤和呼吸防护。注意压力、液位、结霜、声响与风向变化。' },
  { no: '04', title: '专业协同 · 动态评估', en: 'ASSESS', text: 'LNG 罐车事故涉及罐体、低温、压力与可燃气体多重风险，需要消防、公安、交通、医疗、企业技术力量协同研判；警戒范围和战术应随着检测结果、风向、压力与罐体状态动态调整。' },
];

const fieldRules = [
  { no: '01', title: '水不是万能', en: 'WATER ≠ CURE-ALL', text: '雾状水幕可作隔离稀释或保护，但射水目标、形态、角度与距离必须由专业指挥确定。不盲目向罐体、管线、安全阀或结霜面射水，严禁直流水冲击泄漏点与低温金属。' },
  { no: '02', title: '阀不是随便拧的', en: 'VALVES NEED JUDGEMENT', text: '紧急切断、放空阀、安全阀、切换手柄各有特定逻辑；误操作可能让泄漏扩大、压力骤升。没有实车资料、训练和授权，不触碰真实设备的任何阀门。' },
  { no: '03', title: '火，不是都该先灭', en: 'FIRE IS NOT ONE THING', text: '外部明火（如轮胎火）需积极扑灭并冷却邻近金属；已点燃的泄漏气体在泄漏源未控制前，是否熄灭必须审慎并服从现场指挥，否则未燃蒸气可能形成更危险的爆炸性混合气。' },
];

/* --------------------------------- Markup --------------------------------- */

const fieldGuideMarkup = `
  <div class="fg-bar" id="fgBar">
    <a class="fg-bar__brand" href="#experience" aria-label="CRYO ATLAS 返回三维整车">
      <svg viewBox="0 0 44 44" aria-hidden="true"><path d="M22 3.5 38 12.8v18.4L22 40.5 6 31.2V12.8L22 3.5Z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M22 12.5v19M13.8 17.2l16.4 9.6M30.2 17.2l-16.4 9.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="22" cy="22" r="3.2" fill="currentColor"/></svg>
      <span><b>CRYO ATLAS</b><small>FIELD GUIDE · 初稿 v0.6</small></span>
    </a>
    <nav class="fg-bar__links" aria-label="图谱章节">
      <a href="#systems" data-section="systems">02 系统图谱</a>
      <a href="#flows" data-section="flows">03 装卸原理</a>
      <a href="#response" data-section="response">04 消防处置</a>
      <a href="#feedback">意见反馈</a>
    </nav>
    <a class="fg-bar__back" href="#experience"><span aria-hidden="true">↺</span><span>回到 3D 整车</span></a>
  </div>

  <div class="fg">
    <!-- ======================= 02 · FIELD ATLAS ======================= -->
    <section class="chapter chapter--atlas" id="systems" aria-labelledby="systemsTitle">
      <div class="fg-wrap">
        <header class="chapter__head">
          <div class="chapter__kicker"><span>CHAPTER 02</span><i></i><span>FIELD ATLAS</span></div>
          <h2 id="systemsTitle">先看骨架，<br /><em>再认设备。</em></h2>
          <div class="chapter__lede">
            <p>三维整车回答“它由哪些部分组成”。从这一章开始，我们把目光移到<span>720云导览</span>里那些值得停下来的实物细节：绝热夹层怎样包裹内罐？操作箱里的一排手轮，各自住在哪条管路上？</p>
            <p class="chapter__small">根据公开资料重新绘制的教学示意 · 不是实车图纸</p>
          </div>
        </header>

        <div class="chapter__stats" aria-label="本章内容概览">
          <div><b>10</b><span>720云导览场景<br /><small>公开全景资料</small></span></div>
          <div><b>05</b><span>操作箱系统切片<br /><small>液 / 增 / 气 / 切 / 仪</small></span></div>
          <div><b>05</b><span>罐体剖面观察点<br /><small>原创矢量示意</small></span></div>
          <div class="chapter__stats-note"><span>01 — 03</span><p>看结构 · 找设备 · 理路线</p></div>
        </div>

        <!-- 2.1 tank cutaway -->
        <div class="subhead">
          <div><span class="subhead__no">2.1</span><h3>把绝热层“剥开”来看</h3></div>
          <p>先点击左侧光点，再读右侧说明。</p>
        </div>
        <div class="tanklab">
          <div class="tanklab__visual">
            <div class="tanklab__label"><span class="live-pulse" aria-hidden="true"></span> INTERACTIVE CUTAWAY <i>·</i> 原创剖面示意</div>
            ${tankArt}
            <div class="tank-pins" id="tankPins" role="group" aria-label="罐体结构观察点">
              ${tankParts.map(p => `<button type="button" class="tank-pin${p.id === 'inner' ? ' is-active' : ''}" data-part="${p.id}" style="--x:${p.x};--y:${p.y};--pin-accent:${p.accent}" aria-label="${p.num} ${p.title}，查看说明" aria-pressed="${p.id === 'inner'}"><span>${p.num}</span><i>${p.title}</i></button>`).join('')}
            </div>
          </div>
          <div class="tank-readout" id="tankReadout" aria-live="polite"></div>
        </div>

        <!-- 2.2 cabinet systems -->
        <div class="subhead subhead--spaced">
          <div><span class="subhead__no">2.2</span><h3>操作箱：五组“系统切片”</h3></div>
          <p>每一组都能在 720云操作箱场景里找到对应的观察点。</p>
        </div>
        <div class="cabinet">
          <div class="cabinet__tabs" id="systemTabs" role="tablist" aria-label="操作箱系统分类">
            ${systems.map((s, i) => `<button type="button" role="tab" id="sys-tab-${s.id}" aria-controls="systemPanel" aria-selected="${i === 0}" class="cabinet__tab${i === 0 ? ' is-active' : ''}" data-system="${s.id}" style="--sys-accent:${s.accent}"><span>${s.no}</span>${s.label}</button>`).join('')}
          </div>
          <div class="system-panel" id="systemPanel" role="tabpanel" aria-labelledby="sys-tab-liquid" aria-live="polite"></div>
          <p class="cabinet__footnote"><span>i</span> 以上名称、材料与数值均按 720云导览中该型车的公开讲解整理，只用于理解典型结构。不同厂家、批次与车型的配置可能存在差异，实车以铭牌、说明书及有效检验资料为准。</p>
        </div>
      </div>
    </section>

    <!-- ======================= 03 · PROCESSES ======================= -->
    <section class="chapter chapter--flows" id="flows" aria-labelledby="flowsTitle">
      <div class="fg-wrap">
        <header class="chapter__head">
          <div class="chapter__kicker chapter__kicker--blue"><span>CHAPTER 03</span><i></i><span>HOW IT MOVES</span></div>
          <h2 id="flowsTitle">一罐 LNG，<br /><em>三种去向。</em></h2>
          <div class="chapter__lede">
            <p>装车时，它从站场进入罐内；卸车时，它靠压差从罐内流出；压力不够时，一小股液体被汽化后送回罐内“补压”。点选下面的三个页签，看同一条条管路怎样完成不同的任务。</p>
            <p class="chapter__small">原理示意 · 不展示操作顺序与整定值</p>
          </div>
        </header>

        <div class="flowlab" id="flowlab">
          <div class="flowlab__top">
            <div class="flow-tabs" id="flowTabs" role="tablist" aria-label="工艺原理模式">
              ${processes.map((p, i) => `<button type="button" role="tab" id="flow-tab-${p.id}" aria-controls="flowPanel" aria-selected="${i === 0}" class="flow-tab${i === 0 ? ' is-active' : ''}" data-flow="${p.id}" style="--flow-accent:${p.accent}"><span>${String.fromCharCode(65 + i)}</span>${p.label}<small>${p.en}</small></button>`).join('')}
            </div>
            <div class="flowlab__legend"><span class="live-pulse" aria-hidden="true"></span>热力过程 · 动画轨迹仅示意方向</div>
          </div>
          <div id="flowPanel" role="tabpanel" aria-labelledby="flow-tab-load" aria-live="polite"></div>
        </div>

        <div class="process-notes">
          <div><span>关键概念 01</span><b>压差</b><p>罐内压力与接收端压力不同，才有推动液体的动力。液位越低、温度越低，卸液时越可能需要增压回路维持压差。</p></div>
          <div><span>关键概念 02</span><b>热交换</b><p>汽化器把外界环境的热量传递给低温 LNG。液体吸热变成气体，返回罐内后提高气相压力，完成“增压”。</p></div>
          <div><span>关键概念 03</span><b>相变</b><p>同一种物质，在同一罐内同时存在液相与气相。读压力表的时候，也别忽略温度、液位和外界热源对它造成的影响。</p></div>
        </div>
      </div>
    </section>

    <!-- ======================= 04 · RESPONSE NOTES ======================= -->
    <section class="chapter chapter--response" id="response" aria-labelledby="responseTitle">
      <div class="fg-wrap">
        <header class="chapter__head">
          <div class="chapter__kicker chapter__kicker--fire"><span>CHAPTER 04</span><i></i><span>RESPONSE NOTES</span></div>
          <h2 id="responseTitle">先读懂危险，<br /><em>再谈处置。</em></h2>
          <div class="chapter__lede">
            <p>这一部分参考《LNG罐车处置》公开培训课件，把消防视角下的危险特性、到场研判和七类典型情景整理成<span>可点选的教学笔记</span>。它回答“为什么这样想”，而不是发布“现在该怎么做”。</p>
            <p class="chapter__small">公开课件学习整理 · 非现行规范 · 非现场处置指令</p>
          </div>
        </header>

        <div class="safety-banner" role="note" aria-label="消防内容使用声明">
          <div class="safety-banner__icon">${glyph.alert}</div>
          <div>
            <strong>这是历史课件研读笔记，不是操作规程。</strong>
            <p>以下内容仅供教学展示与交流，<b>不代替</b>现行法律法规、应急预案、车型技术资料与现场指挥员命令。<b>请勿</b>依据本页对真实车辆进行开阀、关阀、排放、点火、冷却、移动或拆解。一切真实事故处置必须由受训专业人员在统一指挥下实施。</p>
          </div>
        </div>

        <div class="subhead subhead--fire">
          <div><span class="subhead__no">4.1</span><h3>先认识四类危险</h3></div>
          <p>冷、燃、重、压——四个字，四种不同的伤害路径。</p>
        </div>
        <div class="hazards">
          ${hazards.map(h => `<article class="hazard hazard--${h.className}"><div class="hazard__top"><span class="hazard__icon">${h.icon}</span><small>${h.en}</small></div><h4>${h.title}</h4><p>${h.text}</p></article>`).join('')}
        </div>

        <div class="subhead subhead--fire subhead--spaced">
          <div><span class="subhead__no">4.2</span><h3>到场之后，先想这四件事</h3></div>
          <p>以下为一般性教学提示，处置行动服从现场指挥。</p>
        </div>
        <div class="arrival">
          <div class="zones-card">
            <div class="zones-card__head"><span class="zones-card__tag">课件示例 · 警戒分级</span><h4>由内向外，先留出安全边界。</h4></div>
            <div class="zones-card__body">
              <div class="zones-orb" aria-hidden="true">
                <span class="zones-orb__ring zones-orb__ring--3"></span>
                <span class="zones-orb__ring zones-orb__ring--2"></span>
                <span class="zones-orb__ring zones-orb__ring--1"></span>
                <span class="zones-orb__truck">LNG</span>
              </div>
              <div class="zones-legend">
                <div class="zone-row zone-row--1"><b>150<small>m</small></b><div><strong>警戒区</strong><span>核心危险区 · 控制人员进出</span></div></div>
                <div class="zone-row zone-row--2"><b>500<small>m</small></b><div><strong>疏导区</strong><span>组织下风向人员有序撤离</span></div></div>
                <div class="zone-row zone-row--3"><b>1000<small>m</small></b><div><strong>紧急警戒区</strong><span>大范围预警 · 做好应急准备</span></div></div>
              </div>
            </div>
            <p class="zones-card__note">${glyph.info}<span>以上三级数字来自课件第72页的示例，<b>不是固定标准或本页给出的处置指令</b>。实际距离应根据泄漏量、风向、地形、人群密度、检测数据和指挥评估动态调整；特别要向<b>下风向</b>延伸。</span></p>
          </div>
          <div class="basics">
            ${basics.map(b => `<article class="basic"><span class="basic__no">${b.no}</span><div><small>${b.en}</small><h4>${b.title}</h4><p>${b.text}</p></div></article>`).join('')}
          </div>
        </div>

        <div class="subhead subhead--fire subhead--spaced">
          <div><span class="subhead__no">4.3</span><h3>七种现场，最怕只看一眼</h3></div>
          <p>点击情景名称切换。先读“看到了什么”，再读风险与处置逻辑。</p>
        </div>
        <div class="triage">
          <div class="triage__rail" id="incidentRail" role="tablist" aria-label="事故情景" aria-orientation="vertical">
            ${incidents.map((inc, i) => `<button type="button" role="tab" id="case-tab-${inc.id}" aria-controls="incidentPanel" aria-selected="${i === 0}" tabindex="${i === 0 ? '0' : '-1'}" class="triage__tab${i === 0 ? ' is-active' : ''}" data-incident="${inc.id}" style="--in-accent:${inc.accent}"><span class="triage__tab-no">${inc.no}</span><span class="triage__tab-text"><b>${inc.short}</b><small>${inc.label}</small></span><i></i></button>`).join('')}
          </div>
          <div class="incident-panel" id="incidentPanel" role="tabpanel" aria-labelledby="case-tab-fire" aria-live="polite"></div>
        </div>

        <div class="subhead subhead--fire subhead--spaced">
          <div><span class="subhead__no">4.4</span><h3>留给记忆的三句话</h3></div>
          <p>带走的是判断方式，不是一套可以照抄的动作。</p>
        </div>
        <div class="field-rules">
          ${fieldRules.map(r => `<article class="field-rule"><span class="field-rule__no">${r.no}</span><small>${r.en}</small><h4>${r.title}</h4><p>${r.text}</p></article>`).join('')}
        </div>

        <div class="source-note">
          <div class="source-note__title"><span>SOURCES & BOUNDARIES</span><h4>参考来源与使用边界</h4></div>
          <div class="source-note__grid">
            <p><b>720云 · LNG 槽罐车结构全景导览</b><span>杨黎仁 · 10 个教学场景 · 页面快照更新于 2025-09-19。本页对其文字讲解进行改写与结构化，没有复制原站全景图片或模型。</span></p>
            <p><b>《LNG 罐车处置》培训课件</b><span>梁雄 · 2020 年 10 月 · 全 81 页。本页仅整理第 54–80 页公开教学内容，并对旧课件中的具体操作用保守的教学语言重述。</span></p>
            <p><b>课件自身的边界</b><span>课件在第 80 页明确写道：以上仅是经验总结，不能生搬硬套，需科学研判、评估、决策，避免次生事故。本页同样只适用于教学与讨论。</span></p>
          </div>
        </div>
      </div>
    </section>

    <section class="feedback" id="feedback" aria-labelledby="feedbackTitle">
      <div class="fg-wrap">
        <header class="fb-head">
          <div>
            <span class="fb-kicker">OPEN REVIEW · 公开评审</span>
            <h2 id="feedbackTitle">把看到的，<em>留下来。</em></h2>
          </div>
          <p class="fb-head__copy">这页是持续修订的教学展示。发现标注错位、术语不准、材质不自然，或想补充新的装置说明，都可以公开提交；每一条意见都有编号，方便回查、讨论和关闭。</p>
        </header>

        <div class="fb-board">
          <article class="fb-intro">
            <span class="fb-eyebrow">HOW TO LEAVE FEEDBACK</span>
            <h3>在线提交一条修改建议</h3>
            <p>反馈保存在本项目的 GitHub Issues 中，打开页面就能阅读；提交或追评需要登录 GitHub 账号，不会在本站收集密码或个人信息。</p>
            <ol class="fb-steps">
              <li><b>01</b><span>点下方<strong>“在 GitHub 提交公开意见”</strong>，标题和表单已为你预填。</span></li>
              <li><b>02</b><span>写清<strong>页面 / 模块、看到的问题、希望怎么改</strong>，需要时附截图或资料链接。</span></li>
              <li><b>03</b><span>发布后告诉维护者<strong>“按第 #编号 条意见修改”</strong>，即可定位到这一条。</span></li>
              <li><b>04</b><span>修改完成并在 Issue 回复后关闭；关掉的建议仍保留在下方列表供回查。</span></li>
            </ol>
            <div class="fb-actions">
              <a class="fb-btn fb-btn--primary" href="https://github.com/LTAsCE/lng-cryo-atlas/issues/new" target="_blank" rel="noopener noreferrer" data-feedback-new>在 GitHub 提交公开意见 <span aria-hidden="true">↗</span></a>
              <a class="fb-btn fb-btn--quiet" href="https://github.com/LTAsCE/lng-cryo-atlas/issues" target="_blank" rel="noopener noreferrer">查看全部 Issues</a>
            </div>
            <p class="fb-note">GitHub Issue 是公开页面。请勿在标题、正文、截图或附件里填写手机号、车牌、企业内部资料、账号密码等敏感信息。</p>
          </article>

          <article class="fb-inbox" aria-label="公开修改意见列表">
            <header class="fb-inbox__head">
              <div class="fb-inbox__title">
                <h3>大家提出的意见</h3>
                <span class="fb-count" data-feedback-count aria-label="意见数量">—</span>
              </div>
              <button type="button" class="fb-refresh" data-feedback-refresh aria-label="刷新公开意见">↻ 刷新</button>
            </header>
            <div class="fb-list" data-feedback-list aria-live="polite">
              <div class="fb-empty"><div><strong>正在读取公开意见…</strong><p>正在从项目的 GitHub Issues 获取最新反馈。</p></div></div>
            </div>
            <footer class="fb-inbox__foot">
              <span data-feedback-status>只读取公开 Issue · 不在本站保存访客数据</span>
              <a href="https://github.com/LTAsCE/lng-cryo-atlas/issues" target="_blank" rel="noopener noreferrer">在 GitHub 打开全部讨论 ↗</a>
            </footer>
          </article>
        </div>
      </div>
    </section>

    <footer class="fg-footer">
      <div class="fg-wrap fg-footer__inner">
        <div class="fg-footer__brand"><b>CRYO ATLAS</b><span>移动的低温能源 · 可读的运输装备</span></div>
        <p>展示初稿 v0.6 · 参考 CAD + 720 配色 + PBR 材质精修，不构成实车参数、作业规程或现场处置依据。</p>
        <div class="fg-footer__links"><a href="#experience">三维整车</a><a href="#systems">系统图谱</a><a href="#flows">装卸原理</a><a href="#response">消防处置</a><a href="#feedback">在线意见</a></div>
      </div>
    </footer>
  </div>`;

function renderTankCard(id) {
  const p = tankParts.find(x => x.id === id) || tankParts[0];
  const readout = document.getElementById('tankReadout');
  readout.style.setProperty('--ro-accent', p.accent);
  readout.innerHTML = `
    <div class="tank-readout__top"><span class="tank-readout__num">${p.num}<small>/ ${String(tankParts.length).padStart(2, '0')}</small></span><span class="tank-readout__tag">${p.tag}</span></div>
    <h3>${p.title}</h3><div class="tank-readout__en">${p.en}</div>
    <p class="tank-readout__desc">${p.desc}</p>
    <div class="tank-readout__notes">${p.notes.map(n => `<span>${n}</span>`).join('')}</div>
    <div class="tank-readout__hint"><span class="tank-readout__eye">${glyph.eye}</span><div><b>读图提示 · LOOK CLOSER</b><p>${p.hint}</p></div></div>
    <div class="tank-readout__source">${glyph.info}<span>结构名称与材料线索据 720云公开导览整理；图为原创示意，不作为制造或检验依据。</span></div>`;
}

function selectTank(id) {
  document.querySelectorAll('.tank-pin').forEach(btn => {
    const on = btn.dataset.part === id;
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-pressed', String(on));
  });
  renderTankCard(id);
}

function selectSystem(id) {
  const s = systems.find(x => x.id === id) || systems[0];
  document.querySelectorAll('.cabinet__tab').forEach(btn => {
    const on = btn.dataset.system === s.id;
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-selected', String(on));
  });
  const panel = document.getElementById('systemPanel');
  panel.style.setProperty('--sys-accent', s.accent);
  panel.setAttribute('aria-labelledby', `sys-tab-${s.id}`);
  panel.innerHTML = systemPanel(s);
}

function renderFlow(id) {
  const p = processes.find(x => x.id === id) || processes[0];
  const lab = document.getElementById('flowlab');
  lab.style.setProperty('--flow-accent', p.accent);
  lab.dataset.mode = p.id;
  document.querySelectorAll('.flow-tab').forEach(btn => {
    const on = btn.dataset.flow === p.id;
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-selected', String(on));
  });
  const panel = document.getElementById('flowPanel');
  panel.setAttribute('aria-labelledby', `flow-tab-${p.id}`);
  panel.innerHTML = `
    <div class="flow-intro"><div><span class="flow-intro__eyebrow">${p.en} · 原理演示</span><h3>${p.title}</h3></div><p>${p.summary}</p></div>
    <div class="flow-track">
      ${p.steps.map((st, i) => `<article class="flow-step" style="--step-i:${i}">
        <div class="flow-step__top"><span class="flow-step__no">${String(i + 1).padStart(2, '0')}</span><span class="flow-step__glyph" aria-hidden="true">${st.glyph}</span></div>
        <h4>${st.title}</h4><p>${st.text}</p>
      </article>`).join('')}
    </div>
    <div class="flow-principle"><span class="flow-principle__mark">${glyph.drop}</span><div><small>核心原理 · KEY IDEA</small><strong>${p.principle}</strong></div></div>
    <p class="flow-note">${glyph.info}<span>${p.note}</span></p>`;
}

function renderIncident(id, focusTab = false) {
  const inc = incidents.find(x => x.id === id) || incidents[0];
  const panel = document.getElementById('incidentPanel');
  panel.style.setProperty('--in-accent', inc.accent);
  panel.setAttribute('aria-labelledby', `case-tab-${inc.id}`);
  panel.innerHTML = incidentPanel(inc);
  document.querySelectorAll('.triage__tab').forEach(btn => {
    const on = btn.dataset.incident === inc.id;
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-selected', String(on));
    btn.tabIndex = on ? 0 : -1;
    if (on && focusTab) btn.focus();
  });
}

function initFieldGuide() {
  const guide = document.getElementById('fieldGuide');
  if (!guide) return;
  guide.innerHTML = fieldGuideMarkup;

  // Tank cutaway controls
  const pins = document.getElementById('tankPins');
  renderTankCard('inner');
  pins.addEventListener('click', (event) => {
    const btn = event.target.closest('.tank-pin');
    if (btn) selectTank(btn.dataset.part);
  });

  // System tabs
  const sysTabs = document.getElementById('systemTabs');
  selectSystem('liquid');
  sysTabs.addEventListener('click', (event) => {
    const btn = event.target.closest('.cabinet__tab');
    if (btn) selectSystem(btn.dataset.system);
  });
  sysTabs.addEventListener('keydown', (event) => {
    const btns = [...sysTabs.querySelectorAll('.cabinet__tab')];
    const at = btns.indexOf(document.activeElement);
    if (at < 0) return;
    let next = -1;
    if (event.key === 'ArrowRight') next = (at + 1) % btns.length;
    if (event.key === 'ArrowLeft') next = (at - 1 + btns.length) % btns.length;
    if (next >= 0) { event.preventDefault(); btns[next].focus(); selectSystem(btns[next].dataset.system); }
  });

  // Process tabs
  const flowTabs = document.getElementById('flowTabs');
  renderFlow('load');
  flowTabs.addEventListener('click', (event) => {
    const btn = event.target.closest('.flow-tab');
    if (btn) renderFlow(btn.dataset.flow);
  });
  flowTabs.addEventListener('keydown', (event) => {
    const btns = [...flowTabs.querySelectorAll('.flow-tab')];
    const at = btns.indexOf(document.activeElement);
    if (at < 0) return;
    let next = -1;
    if (event.key === 'ArrowRight') next = (at + 1) % btns.length;
    if (event.key === 'ArrowLeft') next = (at - 1 + btns.length) % btns.length;
    if (next >= 0) { event.preventDefault(); btns[next].focus(); renderFlow(btns[next].dataset.flow); }
  });

  // Incident tabs
  const rail = document.getElementById('incidentRail');
  renderIncident('fire');
  rail.addEventListener('click', (event) => {
    const btn = event.target.closest('.triage__tab');
    if (btn) renderIncident(btn.dataset.incident);
  });
  rail.addEventListener('keydown', (event) => {
    const btns = [...rail.querySelectorAll('.triage__tab')];
    const at = btns.indexOf(document.activeElement);
    if (at < 0) return;
    let next = -1;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = (at + 1) % btns.length;
    if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = (at - 1 + btns.length) % btns.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = btns.length - 1;
    if (next >= 0) { event.preventDefault(); renderIncident(btns[next].dataset.incident, true); }
  });

  // The sticky guide bar highlights the chapter that currently owns the viewport.
  const sectionLinks = [...guide.querySelectorAll('.fg-bar__links a')];
  const sections = ['systems', 'flows', 'response'].map(id => document.getElementById(id));
  const setCurrent = (id) => sectionLinks.forEach(a => {
    const on = a.dataset.section === id;
    a.classList.toggle('is-current', on);
    if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  });
  // A scroll-position check is more reliable here than a narrow IntersectionObserver
  // band: the chapters are very tall, and fast wheel/trackpad jumps can skip the band.
  let spyTicking = false;
  const updateCurrentSection = () => {
    spyTicking = false;
    const readingLine = Math.max(140, window.innerHeight * 0.34);
    let active = 'systems';
    for (const id of ['systems', 'flows', 'response']) {
      const section = document.getElementById(id);
      if (section && section.getBoundingClientRect().top <= readingLine) active = id;
    }
    setCurrent(active);
  };
  window.addEventListener('scroll', () => {
    if (spyTicking) return;
    spyTicking = true;
    requestAnimationFrame(updateCurrentSection);
  }, { passive: true });
  window.addEventListener('resize', updateCurrentSection, { passive: true });
  updateCurrentSection();

  // Smooth scroll accounts for the sticky bar; reduced-motion users jump instantly.
  guide.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', (event) => {
      const id = link.getAttribute('href').slice(1);
      const target = document.getElementById(id);
      if (!target) return;
      event.preventDefault();
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (id === 'experience') {
        window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
        history.replaceState(null, '', '#experience');
      } else {
        target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        history.replaceState(null, '', `#${id}`);
      }
    });
  });
}

initFieldGuide();
initFeedback();
