import './style.css'
import * as THREE from 'three'

const SECTION_COUNT = 4
let currentSection = 0
let isAnimating = false

const sectionsContainer = document.getElementById('sections')

const scene = new THREE.Scene()
scene.fog = new THREE.Fog(0x0a0a0a, 10, 25)

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100)
camera.position.set(0, 2, 6)

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.shadowMap.enabled = true
document.body.prepend(renderer.domElement)

const ambientLight = new THREE.AmbientLight(0x404060, 0.5)
scene.add(ambientLight)

const dirLight = new THREE.DirectionalLight(0xffffff, 2)
dirLight.position.set(5, 10, 5)
dirLight.castShadow = true
scene.add(dirLight)

const fillLight = new THREE.DirectionalLight(0x4ecdc4, 0.5)
fillLight.position.set(-5, 0, 5)
scene.add(fillLight)

const sectionPositions = []
for (let i = 0; i < SECTION_COUNT; i++) {
  const x = i * 6
  sectionPositions.push(x)

  const group = new THREE.Group()
  group.position.x = x

  const platform = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 2.2, 0.2, 32),
    new THREE.MeshStandardMaterial({
      color: [0x1a1a2e, 0x16213e, 0x0f3460, 0x533483][i],
      metalness: 0.3,
      roughness: 0.7,
    })
  )
  platform.position.y = -0.1
  platform.receiveShadow = true
  group.add(platform)

  const geo = [new THREE.BoxGeometry(1, 1, 1), new THREE.SphereGeometry(0.6, 32, 32), new THREE.TorusGeometry(0.6, 0.25, 16, 32), new THREE.ConeGeometry(0.7, 1.2, 6)][i]
  const mat = new THREE.MeshStandardMaterial({
    color: [0xff6b6b, 0x4ecdc4, 0xffe66d, 0x6c5ce7][i],
    metalness: 0.4,
    roughness: 0.3,
  })
  const mesh = new THREE.Mesh(geo, mat)
  mesh.position.y = 0.7
  mesh.castShadow = true
  group.add(mesh)
  mesh.userData = { baseY: 0.7, speed: 0.5 + i * 0.2 }

  scene.add(group)
}

const particlesGeo = new THREE.BufferGeometry()
const particlesCount = 2000
const pos = new Float32Array(particlesCount * 3)
for (let i = 0; i < particlesCount * 3; i++) {
  pos[i] = (Math.random() - 0.5) * 50
}
particlesGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
const particlesMat = new THREE.PointsMaterial({
  size: 0.05,
  color: 0x4ecdc4,
  transparent: true,
  opacity: 0.6,
})
const particles = new THREE.Points(particlesGeo, particlesMat)
scene.add(particles)

sectionsContainer.style.transform = 'translateX(0vw)'

function goToSection(index) {
  if (isAnimating || index === currentSection) return
  isAnimating = true
  currentSection = index

  const targetX = sectionPositions[index]
  const startX = camera.position.x
  const startSection = Math.round(startX / 6)
  const duration = 800
  const startTime = performance.now()

  function animateCamera(time) {
    const elapsed = time - startTime
    const t = Math.min(elapsed / duration, 1)
    const ease = 1 - Math.pow(1 - t, 3)
    camera.position.x = startX + (targetX - startX) * ease

    const current = startSection + (index - startSection) * ease
    sectionsContainer.style.transform = `translateX(${-current * 100}vw)`

    document.querySelectorAll('.nav-link').forEach((el) => el.classList.remove('active'))
    document.querySelector(`.nav-link[data-section="${index}"]`)?.classList.add('active')
    document.querySelectorAll('.dot').forEach((el) => el.classList.remove('active'))
    document.querySelector(`.dot[data-index="${index}"]`)?.classList.add('active')

    if (t < 1) {
      requestAnimationFrame(animateCamera)
    } else {
      camera.position.x = targetX
      isAnimating = false
    }
  }
  requestAnimationFrame(animateCamera)
}

document.querySelectorAll('.nav-link').forEach((link) => {
  link.addEventListener('click', (e) => {
    e.preventDefault()
    goToSection(parseInt(link.dataset.section))
  })
})

document.querySelectorAll('.dot').forEach((dot) => {
  dot.addEventListener('click', () => {
    goToSection(parseInt(dot.dataset.index))
  })
})

document.addEventListener('wheel', (e) => {
  if (isAnimating) return
  if (e.deltaY > 0 && currentSection < SECTION_COUNT - 1) {
    goToSection(currentSection + 1)
  } else if (e.deltaY < 0 && currentSection > 0) {
    goToSection(currentSection - 1)
  }
})

let touchStartX = 0
document.addEventListener('touchstart', (e) => {
  touchStartX = e.touches[0].clientX
})
document.addEventListener('touchend', (e) => {
  const diff = touchStartX - e.changedTouches[0].clientX
  if (Math.abs(diff) > 50) {
    if (diff > 0 && currentSection < SECTION_COUNT - 1) goToSection(currentSection + 1)
    else if (diff < 0 && currentSection > 0) goToSection(currentSection - 1)
  }
})

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
})

const clock = new THREE.Clock()

function animate() {
  requestAnimationFrame(animate)
  const t = clock.getElapsedTime()

  scene.children.forEach((child) => {
    if (child.isGroup) {
      child.children.forEach((mesh) => {
        if (mesh.isMesh && mesh.geometry.type !== 'CylinderGeometry') {
          mesh.rotation.x = t * mesh.userData.speed * 0.5
          mesh.rotation.z = t * mesh.userData.speed * 0.3
          mesh.position.y = mesh.userData.baseY + Math.sin(t * mesh.userData.speed + mesh.position.x) * 0.15
        }
      })
    }
  })

  particles.rotation.y = t * 0.02

  renderer.render(scene, camera)
}

animate()
