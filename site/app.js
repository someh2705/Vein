const scenes = {
  glass_room: {
    area: 'Light transport', file: 'ichor/rt_scene',
    facts: [['Primitives', '32'], ['Area lights', '1'], ['Default sampling', '128 spp']],
    text: document.querySelector('#detail').textContent,
  },
  coin_cascade: {
    area: 'Rigid bodies', video: 'cascade', file: 'osteon/rigid2d_rot',
    facts: [['Disks', '1,080'], ['Gears', '5'], ['Fixed steps', '360']],
    text: 'Follow a coin from the hopper to the floor. Each disk has a generational handle. The solver updates its position and rotation before the renderer reads the component.',
  },
  ocean_balls: {
    area: 'Buoyancy', video: 'buoyancy', file: 'osteon/ocean_buoyancy',
    facts: [['Bodies', '288'], ['Materials', '10'], ['Wave trains', '6']],
    text: 'Ice and cork rise with the waves while steel sinks. Each sphere in the ray tracer comes from the position, radius and material of a live buoyancy component.',
  },
  nordic_dining: {
    area: 'Interior lighting', video: 'interior', file: 'ichor/src_3d',
    facts: [['Camera', 'Animated'], ['Lighting', 'Radiance cache'], ['Capture', '30 fps']],
    text: 'Four glTF files supply the room, vase, saucer and pendant shades. The renderer caches lighting at startup and spends additional samples at changes in depth, surface normal and material.',
  },
  infinite_city: {
    area: 'Distributed authority', video: 'authority', file: 'capillary/distributed_authority',
    facts: [['Simulated peers', '4'], ['Vehicles', '144'], ['Tick rates', '2–20 Hz']],
    text: 'Follow P1 and P2 through the same city. At 1:33, P2 disconnects and P3 takes the right view. P2 returns at 1:52. All four peers run locally. The RTT gauge is scripted.',
  },
}

const repo = 'https://github.com/someh2705/Vein'
const links = [...document.querySelectorAll('nav a')]
function showScene() {
  const hash = location.hash === '#capillary' ? '#infinite_city' : location.hash
  const active = links.find(link => link.hash === hash) || links[0]
  const id = active.hash.slice(1)
  const scene = scenes[id]
  for (const link of links) {
    if (link === active) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  }
  const title = active.textContent
  document.title = title + ' · Vein'
  document.querySelector('h1').textContent = title
  document.querySelector('#label').textContent = '0' + (links.indexOf(active) + 1) + ' / 05　 ·　 ' + scene.area
  document.querySelector('#detail').textContent = scene.text
  document.querySelector('#source').href = repo + '/tree/main/examples/' + id
  document.querySelector('#core').href = repo + '/blob/main/pkg/' + scene.file + '.blood'
  document.querySelector('code').textContent = 'blood run --release ' + id + '.main'
  const poster = 'assets/' + id + '_render.png'
  const media = document.createElement(scene.video ? 'video' : 'img')
  if (scene.video) {
    media.controls = true
    media.playsInline = true
    media.muted = true
    media.preload = 'metadata'
    media.poster = poster
    media.src = 'assets/' + scene.video + '.mp4'
    media.setAttribute('aria-label', title + ' — silent engine capture')
  } else {
    media.src = poster
    media.alt = 'Mirror and glass spheres under a single panel in a Cornell box'
  }
  document.querySelector('#stage').replaceChildren(media)
  document.querySelector('dl').replaceChildren(...scene.facts.map(([key, value]) => {
    const row = document.createElement('div')
    const term = document.createElement('dt')
    const description = document.createElement('dd')
    term.textContent = key
    description.textContent = value
    row.append(term, description)
    return row
  }))
}
window.addEventListener('hashchange', showScene)
showScene()
