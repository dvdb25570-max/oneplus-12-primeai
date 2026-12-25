import './styles/main.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { EXPLODED_LAYERS_META, smoothstep } from './config/cameraPath';
import {
  CAMERA_LENSES,
  COLOR_ORDER,
  COLOR_VARIANTS,
  EXPLORER_ZONES,
  KEY_SPEC_LINES,
  type ColorId,
  type ZoneId
} from './config/specs';
import { PrimeAudio } from './scene/audio';
import { PrimeSceneEngine, type ExplorerViewPreset } from './scene/engine';

gsap.registerPlugin(ScrollTrigger);

const app = document.getElementById('app')!;

app.innerHTML = `
  <div class="scroll-progress-bar" id="progressBar" aria-hidden="true"></div>

  <div class="stage-fixed" id="stageContainer"></div>

  <div class="error-banner" id="errorBanner" hidden>
    <p id="errorText">Не удалось инициализировать 3D-сцену.</p>
    <button type="button" class="error-retry" id="retryBtn">Повторить</button>
  </div>

  <header class="top-bar" id="topBar">
    <div class="brand-mark">PRIMEAI <span>/ OBJECTS 02</span></div>
    <div class="top-controls">
      <div class="color-swatches" role="group" aria-label="Цвет корпуса OnePlus 12">
        ${COLOR_ORDER.map(
          (id) => `
          <button
            type="button"
            class="swatch-btn ${id === 'emerald' ? 'active' : ''}"
            data-color="${id}"
            aria-label="${COLOR_VARIANTS[id].name}"
            title="${COLOR_VARIANTS[id].name}${COLOR_VARIANTS[id].regionalNote ? ' — ' + COLOR_VARIANTS[id].regionalNote : ''}"
            style="background: radial-gradient(circle at 30% 30%, ${COLOR_VARIANTS[id].swatchHighlight}, ${COLOR_VARIANTS[id].swatchHex});"
          ></button>`
        ).join('')}
      </div>
      <button type="button" class="ghost-btn" id="soundBtn" aria-pressed="false">Звук</button>
      <button type="button" class="ghost-btn" id="demoBtn" aria-pressed="false">Демо · 18 с</button>
      <button type="button" class="ghost-btn" id="toDeviceBtn">К устройству</button>
    </div>
  </header>

  <div class="demo-hud" id="demoHud" hidden>
    <span id="demoTimer">00.0 / 18.0 с</span>
    <button type="button" class="demo-stop-btn" id="demoStopBtn">Прервать</button>
  </div>

  <!-- Hero typography -->
  <div class="hero-type" id="heroType">
    <h1 class="hero-wordmark">ONEPLUS</h1>
    <div class="hero-subtitle">Внутри мощности</div>
    <div class="hero-color-meta" id="heroColorMeta">Flowy Emerald · официальная версия KG</div>
  </div>

  <div class="scroll-cue" id="scrollCue">
    <span class="scroll-cue-line"></span>
    <span>Прокрути, чтобы приблизиться</span>
  </div>

  <!-- Chapter Captions -->
  <section class="chapter-caption" id="capMaterial" aria-live="polite">
    <div class="chapter-kicker">01 / Материал</div>
    <h2 class="chapter-title">Форма, в которой скрыта скорость</h2>
    <div class="chapter-meta">164,3 × 75,8 × 9,15 мм · 220 г</div>
  </section>

  <section class="chapter-caption right-aligned" id="capOpticsMain">
    <div class="chapter-kicker">02 / Основная камера</div>
    <h2 class="chapter-title">Sony LYT-808</h2>
    <div class="chapter-meta">50 МП · 23 мм · f/1.6 · OIS</div>
  </section>

  <section class="chapter-caption right-aligned" id="capOpticsPeri">
    <div class="chapter-kicker">02 / Перископический телеобъектив</div>
    <h2 class="chapter-title">OmniVision OV64B</h2>
    <div class="chapter-meta">64 МП · 70 мм · 3× оптический зум · OIS</div>
  </section>

  <section class="chapter-caption right-aligned" id="capOpticsUltra">
    <div class="chapter-kicker">02 / Ультраширокоугольная</div>
    <h2 class="chapter-title">Sony IMX581</h2>
    <div class="chapter-meta">48 МП · 114° · 14 мм · макро 3,5 см</div>
  </section>

  <section class="chapter-caption" id="capSoc">
    <div class="chapter-kicker">03 / Платформа</div>
    <h2 class="chapter-title">Snapdragon 8 Gen 3</h2>
    <div class="chapter-meta">Adreno 750 · LPDDR5X · UFS 4.0</div>
    <div class="chapter-footnote">Схематичная реконструкция внутренней компоновки</div>
  </section>

  <section class="chapter-caption right-aligned" id="capCooling">
    <div class="chapter-kicker">03 / Охлаждение</div>
    <h2 class="chapter-title">Dual Cryo-velocity VC</h2>
    <div class="chapter-meta">9140 мм² · двухслойная испарительная камера</div>
    <div class="chapter-footnote">Схематичная реконструкция внутренней компоновки</div>
  </section>

  <section class="chapter-caption" id="capExplode">
    <div class="chapter-kicker">04 / Сборка</div>
    <h2 class="chapter-title">Шесть точных слоёв</h2>
    <ul class="layer-list">
      ${EXPLODED_LAYERS_META.map((l) => `<li><span>${l.index}</span>${l.name}</li>`).join('')}
    </ul>
  </section>

  <div class="transition-headline" id="transitionHeadline">
    <h2>Теперь изучи каждую деталь</h2>
  </div>

  <!-- Reduced motion alternative controls -->
  <div class="reduced-motion-bar" aria-label="Быстрый выбор ракурса">
    <button type="button" data-jump="0">Объект</button>
    <button type="button" data-jump="0.43">Оптика</button>
    <button type="button" data-jump="0.79">Разрез</button>
  </div>

  <!-- Scroll Journey Track -->
  <main class="scroll-track" id="scrollTrack" aria-label="Интерактивное путешествие по OnePlus 12"></main>

  <!-- Light Editorial Explorer Section -->
  <section class="explorer-section" id="explorerSection">
    <div class="explorer-grid">
      <div class="explorer-viewport-wrap" id="explorerViewport">
        <div class="explorer-viewport-hint">
          <span id="orbitHint">Потяните для вращения · колесо для зума</span>
          <button type="button" class="mobile-inspect-btn" id="mobileInspectBtn" aria-pressed="false">
            Осмотреть
          </button>
        </div>
      </div>

      <div class="explorer-panel">
        <div class="explorer-header">
          <h2>Теперь изучи каждую деталь</h2>
          <p>
            Свободный просмотр OnePlus 12 стандартной версии. Переключайте цвет корпуса,
            ракурс, внутренние зоны, оптику и иллюстративные режимы зарядки и охлаждения.
          </p>
        </div>

        <div class="spec-lines">
          ${KEY_SPEC_LINES.map(
            (s) => `
            <div class="spec-row">
              <strong>${s.main}</strong>
              <span>${s.sub}</span>
            </div>`
          ).join('')}
        </div>

        <!-- View presets -->
        <div>
          <div class="control-group-title">Ракурс</div>
          <div class="pill-row" id="viewPresetRow">
            <button type="button" class="pill-btn active" data-view="back">Сзади</button>
            <button type="button" class="pill-btn" data-view="front">Спереди</button>
            <button type="button" class="pill-btn" data-view="side">Грань</button>
            <button type="button" class="pill-btn" data-view="cutaway">Внутренний разрез</button>
            <button type="button" class="pill-btn" id="resetViewBtn">Сбросить ракурс</button>
          </div>
        </div>

        <!-- Color switcher -->
        <div>
          <div class="control-group-title">Цвет корпуса</div>
          <div class="pill-row" id="explorerColorRow">
            ${COLOR_ORDER.map(
              (id) => `
              <button type="button" class="pill-btn ${id === 'emerald' ? 'active' : ''}" data-color="${id}">
                ${COLOR_VARIANTS[id].name}
              </button>`
            ).join('')}
          </div>
          <p class="disclaimer-note" id="colorRegionalNote">
            На официальной странице региона Кыргызстана указаны Flowy Emerald и Silky Black.
            Glacial White доступен на отдельных рынках.
          </p>
        </div>

        <!-- Interactive Zones -->
        <div>
          <div class="control-group-title">Зоны устройства</div>
          <div class="pill-row" id="zoneRow">
            ${EXPLORER_ZONES.map(
              (z) => `<button type="button" class="pill-btn" data-zone="${z.id}">${z.label}</button>`
            ).join('')}
          </div>
          <div class="zone-readout" id="zoneReadout">
            <h4 id="zoneTitle">Выберите зону</h4>
            <div class="zone-spec" id="zoneSpec">OnePlus 12 · стандартная версия</div>
            <p id="zoneDesc">Нажмите на одну из кнопок выше, чтобы подсветить узел на 3D-модели.</p>
          </div>
        </div>

        <!-- Interactive Optical Block -->
        <div>
          <div class="control-group-title">Оптический блок камер</div>
          <div class="pill-row" id="lensRow">
            ${CAMERA_LENSES.map(
              (l) => `
              <button type="button" class="pill-btn ${l.id === 'main' ? 'active' : ''}" data-lens="${l.id}">
                ${l.focalMm} мм (${l.zoomLabel})
              </button>`
            ).join('')}
          </div>
          <div class="optics-stage" aria-live="polite">
            <div class="optics-frame" id="opticsFrame">
              <div class="optics-reticle"></div>
            </div>
            <div class="optics-badge">
              <span id="opticsSensor">Sony LYT-808 · 50 МП</span>
              <span id="opticsFocal">23 мм · f/1.6 · 1×</span>
            </div>
          </div>
          <p class="disclaimer-note" id="opticsDesc">
            OIS, эквивалент 23 мм. 6× — in-sensor zoom, значения выше 6× — цифровое увеличение.
          </p>
        </div>

        <!-- Interactive Charging Demo -->
        <div>
          <div class="control-group-title">Демонстрация зарядки (иллюстративно)</div>
          <div class="pill-row" id="chargeModeRow">
            <button type="button" class="pill-btn active" data-charge="wired">100W SUPERVOOC</button>
            <button type="button" class="pill-btn" data-charge="wireless">50W AIRVOOC</button>
          </div>
          <div class="meter-box">
            <div class="meter-header">
              <span id="chargeLevelLabel">Заряд: 24%</span>
              <span id="chargePowerLabel">Мощность: ~96 Вт</span>
            </div>
            <div class="meter-track">
              <div class="meter-fill" id="chargeFill" style="width: 24%;"></div>
            </div>
            <input
              type="range"
              min="5"
              max="100"
              value="24"
              class="range-slider"
              id="chargeSlider"
              aria-label="Уровень заряда батареи"
            />
          </div>
          <p class="disclaimer-note">
            Иллюстративная модель кривой мощности: по мере приближения к 100% мощность зарядки снижается.
            Не является точным прогнозом времени. *100W указано для региональной версии KZ/KG; на ряде рынков параметры отличаются.
          </p>
        </div>

        <!-- Interactive Cooling Demo -->
        <div>
          <div class="control-group-title">Система охлаждения Dual Cryo-velocity VC (иллюстративно)</div>
          <div class="meter-box">
            <div class="meter-header">
              <span>Нагрузка процессора</span>
              <span id="heatLabel">Умеренная · 25%</span>
            </div>
            <div class="meter-track">
              <div class="meter-fill heat" id="heatFill" style="width: 25%;"></div>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value="25"
              class="range-slider"
              id="heatSlider"
              aria-label="Условная нагрузка процессора"
            />
          </div>
          <p class="disclaimer-note">
            При повышении нагрузки подсвечивается распределение тепла по двухслойной испарительной камере (9140 мм²).
            Вентилятор и открытые трубки с жидкостью отсутствуют; шкала условная.
          </p>
        </div>
      </div>
    </div>
  </section>

  <footer class="site-footer">
    <div class="footer-inner">
      <div>
        <strong>PRIMEAI / ВНУТРИ МОЩНОСТИ</strong> — авторский интерактивный проект о OnePlus 12.
      </div>
      <div>
        Источники:
        <a href="https://www.oneplus.com/kz/12/specs" target="_blank" rel="noopener noreferrer">oneplus.com/kz/12/specs</a>,
        <a href="https://www.oneplus.com/us/12" target="_blank" rel="noopener noreferrer">oneplus.com/us/12</a>
        · IP65 (не для погружения в воду)
      </div>
    </div>
  </footer>
`;

// Elements
const stageContainer = document.getElementById('stageContainer')!;
const errorBanner = document.getElementById('errorBanner')!;
const errorText = document.getElementById('errorText')!;
const retryBtn = document.getElementById('retryBtn')!;
const progressBar = document.getElementById('progressBar')!;
const topBar = document.getElementById('topBar')!;
const heroType = document.getElementById('heroType')!;
const heroColorMeta = document.getElementById('heroColorMeta')!;
const scrollCue = document.getElementById('scrollCue')!;
const demoHud = document.getElementById('demoHud')!;
const demoTimer = document.getElementById('demoTimer')!;
const demoBtn = document.getElementById('demoBtn')!;
const demoStopBtn = document.getElementById('demoStopBtn')!;
const soundBtn = document.getElementById('soundBtn')!;
const toDeviceBtn = document.getElementById('toDeviceBtn')!;
const explorerSection = document.getElementById('explorerSection')!;
const mobileInspectBtn = document.getElementById('mobileInspectBtn')!;

const capMaterial = document.getElementById('capMaterial')!;
const capOpticsMain = document.getElementById('capOpticsMain')!;
const capOpticsPeri = document.getElementById('capOpticsPeri')!;
const capOpticsUltra = document.getElementById('capOpticsUltra')!;
const capSoc = document.getElementById('capSoc')!;
const capCooling = document.getElementById('capCooling')!;
const capExplode = document.getElementById('capExplode')!;
const transitionHeadline = document.getElementById('transitionHeadline')!;

const audio = new PrimeAudio();
let engine: PrimeSceneEngine | null = null;
let mobileInspectLocked = false;
let currentChargeMode: 'wired' | 'wireless' = 'wired';

function setCaptionOpacity(el: HTMLElement, opacity: number): void {
  const clamped = Math.max(0, Math.min(1, opacity));
  el.style.opacity = clamped.toFixed(3);
  const y = (1 - clamped) * 14;
  el.style.transform = el.id === 'transitionHeadline' ? `translateY(calc(-50% + ${y}px))` : `translateY(${y}px)`;
}

function updateOverlaysForProgress(p: number): void {
  progressBar.style.transform = `scaleX(${p.toFixed(4)})`;

  // Hero wordmark fades out smoothly as camera approaches (0–12%)
  const heroOp = 1 - smoothstep(0.02, 0.12, p);
  heroType.style.opacity = heroOp.toFixed(3);
  scrollCue.style.opacity = (1 - smoothstep(0.0, 0.06, p)).toFixed(3);

  // Material (12–27%)
  setCaptionOpacity(capMaterial, smoothstep(0.13, 0.18, p) * (1 - smoothstep(0.24, 0.28, p)));

  // Optics sequential callouts (27–43%)
  setCaptionOpacity(capOpticsMain, smoothstep(0.28, 0.31, p) * (1 - smoothstep(0.325, 0.345, p)));
  setCaptionOpacity(capOpticsUltra, smoothstep(0.335, 0.355, p) * (1 - smoothstep(0.37, 0.388, p)));
  setCaptionOpacity(capOpticsPeri, smoothstep(0.378, 0.398, p) * (1 - smoothstep(0.422, 0.445, p)));

  // Internal architecture (57–72%)
  setCaptionOpacity(capSoc, smoothstep(0.56, 0.59, p) * (1 - smoothstep(0.62, 0.645, p)));
  setCaptionOpacity(capCooling, smoothstep(0.635, 0.66, p) * (1 - smoothstep(0.688, 0.71, p)));

  // Exploded assembly (72–87%)
  setCaptionOpacity(capExplode, smoothstep(0.73, 0.765, p) * (1 - smoothstep(0.835, 0.865, p)));

  // Transition into light editorial spread (87–100%)
  const lightOp = smoothstep(0.89, 0.96, p);
  setCaptionOpacity(transitionHeadline, lightOp * (1 - smoothstep(0.985, 1.0, p)));
  topBar.classList.toggle('on-light', p >= 0.91);
}

function syncColorUI(colorId: ColorId): void {
  const v = COLOR_VARIANTS[colorId];
  document.querySelectorAll<HTMLButtonElement>('[data-color]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.color === colorId);
  });
  heroColorMeta.textContent =
    colorId === 'white'
      ? `${v.name} · региональная версия (отдельные рынки)`
      : `${v.name} · официальная версия KG`;
  engine?.setColor(colorId);
}

function initEngine(): void {
  try {
    engine = new PrimeSceneEngine(stageContainer, {
      onProgress: updateOverlaysForProgress,
      onDemoStateChange: (active, elapsed) => {
        demoHud.hidden = !active;
        topBar.classList.toggle('demo-hidden', active);
        demoBtn.setAttribute('aria-pressed', String(active));
        demoTimer.textContent = `${elapsed.toFixed(1).padStart(4, '0')} / 18.0 с`;
        if (active && elapsed >= 14.0) {
          syncColorUI('black');
        }
      },
      onError: (reason) => {
        errorBanner.hidden = false;
        errorText.textContent = reason;
      }
    });
    errorBanner.hidden = true;
  } catch (err) {
    errorBanner.hidden = false;
    errorText.textContent = `Ошибка WebGL: ${err instanceof Error ? err.message : 'неизвестная причина'}`;
  }
}

initEngine();

retryBtn.addEventListener('click', () => {
  engine?.dispose();
  engine = null;
  initEngine();
});

// GSAP ScrollTrigger binding
ScrollTrigger.create({
  trigger: '#scrollTrack',
  start: 'top top',
  end: 'bottom bottom',
  scrub: 0.2,
  onUpdate: (self) => {
    if (!engine) return;
    if (engine.isDemoRunning()) {
      engine.stopDemo();
    }
    engine.setExplorerActive(false);
    stageContainer.classList.remove('interactive');
    engine.setProgress(self.progress);
  }
});

// Explorer section intersection toggles interactive mode
ScrollTrigger.create({
  trigger: '#explorerSection',
  start: 'top 55%',
  end: 'bottom top',
  onEnter: () => {
    engine?.setExplorerActive(true);
    topBar.classList.add('on-light');
    document.querySelectorAll('[data-view]').forEach((b) => b.classList.remove('active'));
    document.querySelector('[data-view="front"]')?.classList.add('active');
    if (window.innerWidth > 768) {
      stageContainer.classList.add('interactive');
    }
  },
  onLeaveBack: () => {
    engine?.setExplorerActive(false);
    mobileInspectLocked = false;
    mobileInspectBtn.classList.remove('active');
    mobileInspectBtn.textContent = 'Осмотреть';
    stageContainer.classList.remove('interactive');
  }
});

// Color switching
document.querySelectorAll<HTMLButtonElement>('[data-color]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const id = btn.dataset.color as ColorId;
    audio.playClick();
    syncColorUI(id);
  });
});

// Sound toggle
soundBtn.addEventListener('click', () => {
  const on = audio.toggle();
  soundBtn.classList.toggle('active', on);
  soundBtn.setAttribute('aria-pressed', String(on));
});

// Demo 18s mode
demoBtn.addEventListener('click', () => {
  if (!engine) return;
  audio.playClick();
  window.scrollTo({ top: 0, behavior: 'auto' });
  engine.startDemo18s();
});

demoStopBtn.addEventListener('click', () => {
  engine?.stopDemo();
});

// Manual wheel cancels demo immediately
window.addEventListener(
  'wheel',
  () => {
    if (engine?.isDemoRunning()) {
      engine.stopDemo();
    }
  },
  { passive: true }
);

// Jump to interactive explorer
toDeviceBtn.addEventListener('click', () => {
  audio.playClick();
  explorerSection.scrollIntoView({ behavior: 'smooth' });
});

// Reduced motion quick jump buttons
document.querySelectorAll<HTMLButtonElement>('[data-jump]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const targetP = Number(btn.dataset.jump || '0');
    const track = document.getElementById('scrollTrack')!;
    const maxScroll = track.offsetHeight - window.innerHeight;
    window.scrollTo({ top: maxScroll * targetP, behavior: 'auto' });
  });
});

// Mobile inspect lock toggle
mobileInspectBtn.addEventListener('click', () => {
  mobileInspectLocked = !mobileInspectLocked;
  mobileInspectBtn.classList.toggle('active', mobileInspectLocked);
  mobileInspectBtn.setAttribute('aria-pressed', String(mobileInspectLocked));
  mobileInspectBtn.textContent = mobileInspectLocked ? 'Готово' : 'Осмотреть';
  stageContainer.classList.toggle('interactive', mobileInspectLocked);
});

// Pointer drag orbit & wheel zoom
let dragging = false;
let lastX = 0;
let lastY = 0;

stageContainer.addEventListener('pointerdown', (e) => {
  if (!stageContainer.classList.contains('interactive')) return;
  dragging = true;
  lastX = e.clientX;
  lastY = e.clientY;
  stageContainer.setPointerCapture(e.pointerId);
});

stageContainer.addEventListener('pointermove', (e) => {
  if (!dragging || !engine) return;
  engine.rotateExplorerBy(e.clientX - lastX, e.clientY - lastY);
  lastX = e.clientX;
  lastY = e.clientY;
});

stageContainer.addEventListener('pointerup', () => {
  dragging = false;
});

stageContainer.addEventListener(
  'wheel',
  (e) => {
    if (!stageContainer.classList.contains('interactive') || !engine) return;
    if (window.innerWidth > 768) {
      engine.zoomExplorerBy(e.deltaY);
    }
  },
  { passive: true }
);

// Explorer view presets
document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const preset = btn.dataset.view as ExplorerViewPreset;
    audio.playClick();
    document.querySelectorAll('[data-view]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    engine?.setViewPreset(preset);
  });
});

document.getElementById('resetViewBtn')!.addEventListener('click', () => {
  audio.playClick();
  document.querySelectorAll('[data-view]').forEach((b) => b.classList.remove('active'));
  document.querySelector('[data-view="back"]')?.classList.add('active');
  document.querySelectorAll('[data-zone]').forEach((b) => b.classList.remove('active'));
  engine?.resetExplorerView();
});

// Zone highlights
document.querySelectorAll<HTMLButtonElement>('[data-zone]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const zId = btn.dataset.zone as ZoneId;
    const info = EXPLORER_ZONES.find((z) => z.id === zId);
    if (!info) return;
    audio.playClick();
    document.querySelectorAll('[data-zone]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('zoneTitle')!.textContent = info.headline;
    document.getElementById('zoneSpec')!.textContent = info.spec;
    document.getElementById('zoneDesc')!.textContent = info.description;
    engine?.setZoneHighlight(zId);
  });
});

// Interactive Optical Block
const opticsFrame = document.getElementById('opticsFrame')!;
const opticsSensor = document.getElementById('opticsSensor')!;
const opticsFocal = document.getElementById('opticsFocal')!;
const opticsDesc = document.getElementById('opticsDesc')!;

document.querySelectorAll<HTMLButtonElement>('[data-lens]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const id = btn.dataset.lens!;
    const spec = CAMERA_LENSES.find((l) => l.id === id);
    if (!spec) return;
    audio.playClick();
    document.querySelectorAll('[data-lens]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');

    const scale = id === 'ultrawide' ? 0.62 : id === 'periscope' ? 1.48 : 1.0;
    opticsFrame.style.transform = `scale(${scale})`;
    opticsSensor.textContent = `${spec.sensor} · ${spec.resolution}`;
    opticsFocal.textContent = `${spec.focalMm} мм · ${spec.aperture} · ${spec.zoomLabel}`;
    opticsDesc.textContent = spec.note ? `${spec.details}. ${spec.note}` : spec.details;
    engine?.setZoneHighlight('cameras');
  });
});

// Interactive Charging Demo (realistic tapering curve)
const chargeSlider = document.getElementById('chargeSlider') as HTMLInputElement;
const chargeLevelLabel = document.getElementById('chargeLevelLabel')!;
const chargePowerLabel = document.getElementById('chargePowerLabel')!;
const chargeFill = document.getElementById('chargeFill')!;

function updateChargingUI(): void {
  const pct = Number(chargeSlider.value);
  const peak = currentChargeMode === 'wired' ? 100 : 50;
  // Realistic power taper: high near low SoC, steps down past 60% and tapers gently to trickle at 100%
  const factor = pct < 50 ? 0.96 : pct < 80 ? 0.65 - (pct - 50) * 0.009 : Math.max(0.08, 0.36 - (pct - 80) * 0.014);
  const watts = pct >= 100 ? 0 : Math.round(peak * factor);

  chargeLevelLabel.textContent = `Заряд: ${pct}%`;
  chargePowerLabel.textContent = pct >= 100 ? 'Зарядка завершена' : `Мощность: ~${watts} Вт`;
  chargeFill.style.width = `${pct}%`;
  engine?.setChargingGlow(pct >= 100 ? 0.1 : watts / 100);
}

document.querySelectorAll<HTMLButtonElement>('[data-charge]').forEach((btn) => {
  btn.addEventListener('click', () => {
    currentChargeMode = btn.dataset.charge as 'wired' | 'wireless';
    audio.playClick();
    document.querySelectorAll('[data-charge]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    updateChargingUI();
  });
});

chargeSlider.addEventListener('input', updateChargingUI);
updateChargingUI();

// Interactive Cooling Demo
const heatSlider = document.getElementById('heatSlider') as HTMLInputElement;
const heatLabel = document.getElementById('heatLabel')!;
const heatFill = document.getElementById('heatFill')!;

function updateCoolingUI(): void {
  const load = Number(heatSlider.value);
  const desc = load < 35 ? 'Умеренная' : load < 70 ? 'Высокая' : 'Пиковая';
  heatLabel.textContent = `${desc} · ${load}%`;
  heatFill.style.width = `${load}%`;
  engine?.setCoolingHeatLevel(load / 100);
}

heatSlider.addEventListener('input', updateCoolingUI);
updateCoolingUI();
