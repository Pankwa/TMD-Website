const starsCanvas = document.getElementById('starsCanvas');
if (starsCanvas) {
  const ctx = starsCanvas.getContext('2d');
  starsCanvas.width = window.innerWidth;
  starsCanvas.height = window.innerHeight;

  const stars = [];
  for (let i = 0; i < 200; i++) {
    stars.push({
      x: Math.random() * starsCanvas.width - starsCanvas.width / 2,
      y: Math.random() * starsCanvas.height - starsCanvas.height / 2,
      z: Math.random() * starsCanvas.width,
      pz: 0
    });
  }

  function drawStars() {
    ctx.fillStyle = 'rgba(10, 15, 30, 0.2)';
    ctx.fillRect(0, 0, starsCanvas.width, starsCanvas.height);

    const cx = starsCanvas.width / 2;
    const cy = starsCanvas.height / 2;

    stars.forEach(function(star) {
      star.pz = star.z;
      star.z -= 3;

      if (star.z <= 0) {
        star.x = Math.random() * starsCanvas.width - cx;
        star.y = Math.random() * starsCanvas.height - cy;
        star.z = starsCanvas.width;
        star.pz = star.z;
      }

      let sx = (star.x / star.z) * starsCanvas.width + cx;
      let sy = (star.y / star.z) * starsCanvas.height + cy;
      let px = (star.x / star.pz) * starsCanvas.width + cx;
      let py = (star.y / star.pz) * starsCanvas.height + cy;

      let size = (1 - star.z / starsCanvas.width) * 3;

      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(sx, sy);
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = size;
      ctx.stroke();
    });

    requestAnimationFrame(drawStars);
  }

  drawStars();
}

const layers = document.querySelectorAll('.layer')
let currentLayer = 0
function showLayer(index){
    layers.forEach(function(layer, i){
        layer.style.opacity = '0';
        layer.style.transform = 'scale(1)';
    });
    layers[index].style.opacity = '1';
    layers[index].style.transform = 'scale(1.08)';
}
if (layers.length > 0) {
  window.addEventListener('scroll', function() {
    let scrollY = window.scrollY;
    currentLayer = Math.floor(scrollY / 300);
    if (currentLayer >= layers.length) {
      currentLayer = layers.length - 1;
    }
    showLayer(currentLayer);
  });
}

if (layers.length > 0) {
  showLayer(0);
  document.body.style.height = '2200px';
}

window.addEventListener('load', function() {
  const M = 1000;
  const m = 100;
  const K = 20000;
  const k = 5000;
  const c = 1000;
  const P0 = 1;

  const omega = [];
  for (let i = 0; i <= 300; i++) {
    omega.push(0.1 + i * (40 / 300));
  }

  const X_amp = [];
  const X_noTMD = [];

  omega.forEach(function(w) {
    let denom = (K - M * w * w);
    X_noTMD.push(Math.abs(P0 / denom));
    let a11 = K + k - M * w * w;
    let a12 = -(k);
    let a21 = -(k);
    let a22 = k - m * w * w;
    let det = a11 * a22 - a12 * a21;
    let X1 = Math.abs((P0 * a22) / det);
    X_amp.push(X1);
  });

  const freqCanvas = document.getElementById('freqChart');
  if (freqCanvas) {
    const freqCtx = freqCanvas.getContext('2d');
    new Chart(freqCtx, {
      type: 'line',
      data: {
        labels: omega.map(w => w.toFixed(2)),
        datasets: [
          {
            label: 'Without TMD',
            data: X_noTMD,
            borderColor: 'red',
            borderDash: [5, 5],
            borderWidth: 2,
            pointRadius: 0
          },
          {
            label: 'With TMD',
            data: X_amp,
            borderColor: '#00d4ff',
            borderWidth: 2,
            pointRadius: 0
          }
        ]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { labels: { color: 'white' } }
        },
        scales: {
          x: {
            ticks: { color: 'white' },
            grid: { color: 'rgba(255,255,255,0.1)' },
            title: { display: true, text: 'Frequency (rad/s)', color: 'white' }
          },
          y: {
            ticks: { color: 'white' },
            grid: { color: 'rgba(255,255,255,0.1)' },
            title: { display: true, text: 'Amplitude', color: 'white' }
          }
        }
      }
    });
  }

  const timeCanvas = document.getElementById('timeChart');
  if (timeCanvas) {
    const dt = 0.01;
    const tEnd = 10;
    const steps = Math.floor(tEnd / dt);
    const tData = [];
    const X1Data = [];
    const X2Data = [];

    let state = [0, 0, 0, 0];

    function force(t) {
      return 500 * Math.sin(2 * t);
    }

    function derivatives(t, y) {
      let F = force(t);
      let dX1 = y[1];
      let dV1 = (1/M) * (F - K*y[0] + c*(y[3]-y[1]) + k*(y[2]-y[0]));
      let dX2 = y[3];
      let dV2 = (1/m) * (-c*(y[3]-y[1]) - k*(y[2]-y[0]));
      return [dX1, dV1, dX2, dV2];
    }
    for (let i = 0; i < steps; i++) {
      let t = i * dt;
      tData.push(t.toFixed(2));
      X1Data.push(state[0]);
      X2Data.push(state[2]);

      let k1 = derivatives(t, state);
      let k2 = derivatives(t + dt/2, state.map((s,j) => s + dt/2 * k1[j]));
      let k3 = derivatives(t + dt/2, state.map((s,j) => s + dt/2 * k2[j]));
      let k4 = derivatives(t + dt, state.map((s,j) => s + dt * k3[j]));
      state = state.map((s,j) => s + (dt/6) * (k1[j] + 2*k2[j] + 2*k3[j] + k4[j]));
    }

    const timeCtx = timeCanvas.getContext('2d');
    new Chart(timeCtx, {
      type: 'line',
      data: {
        labels: tData,
        datasets: [
          {
            label: 'Primary Mass',
            data: X1Data,
            borderColor: '#00d4ff',
            borderWidth: 2,
            pointRadius: 0
          },
          {
            label: 'Damper',
            data: X2Data,
            borderColor: 'red',
            borderDash: [5, 5],
            borderWidth: 2,
            pointRadius: 0
          }
        ]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { labels: { color: 'white' } }
        },
        scales: {
          x: {
            ticks: { color: 'white' },
            grid: { color: 'rgba(255,255,255,0.1)' },
            title: { display: true, text: 'Time (s)', color: 'white' }
          },
          y: {
            ticks: { color: 'white' },
            grid: { color: 'rgba(255,255,255,0.1)' },
            title: { display: true, text: 'Displacement (m)', color: 'white' }
          }
        }
      }
    });
  }
  const effectCanvas = document.getElementById('effectChart');
  if (effectCanvas) {
    const dt2 = 0.01;
    const tEnd2 = 10;
    const steps2 = Math.floor(tEnd2 / dt2);
    const tData2 = [];
    const XwithTMD = [];
    const XnoTMD = [];

    let state2 = [0, 0, 0, 0];
    let stateNoTMD = [0, 0];

    function forceEffect(t) {
      return 500 * Math.sin(2 * t);
    }

    function derivWithTMD(t, y) {
      let F = forceEffect(t);
      let dX1 = y[1];
      let dV1 = (1/M) * (F - K*y[0] + c*(y[3]-y[1]) + k*(y[2]-y[0]));
      let dX2 = y[3];
      let dV2 = (1/m) * (-c*(y[3]-y[1]) - k*(y[2]-y[0]));
      return [dX1, dV1, dX2, dV2];
    }

    function derivNoTMD(t, y) {
      let F = forceEffect(t);
      let dX = y[1];
      let dV = (1/M) * (F - K*y[0]);
      return [dX, dV];
    }

    for (let i = 0; i < steps2; i++) {
      let t = i * dt2;
      tData2.push(t.toFixed(2));
      XwithTMD.push(state2[0]);
      XnoTMD.push(stateNoTMD[0]);

      let k1 = derivWithTMD(t, state2);
      let k2 = derivWithTMD(t + dt2/2, state2.map((s,j) => s + dt2/2 * k1[j]));
      let k3 = derivWithTMD(t + dt2/2, state2.map((s,j) => s + dt2/2 * k2[j]));
      let k4 = derivWithTMD(t + dt2, state2.map((s,j) => s + dt2 * k3[j]));
      state2 = state2.map((s,j) => s + (dt2/6)*(k1[j] + 2*k2[j] + 2*k3[j] + k4[j]));

      let n1 = derivNoTMD(t, stateNoTMD);
      let n2 = derivNoTMD(t + dt2/2, stateNoTMD.map((s,j) => s + dt2/2 * n1[j]));
      let n3 = derivNoTMD(t + dt2/2, stateNoTMD.map((s,j) => s + dt2/2 * n2[j]));
      let n4 = derivNoTMD(t + dt2, stateNoTMD.map((s,j) => s + dt2 * n3[j]));
      stateNoTMD = stateNoTMD.map((s,j) => s + (dt2/6)*(n1[j] + 2*n2[j] + 2*n3[j] + n4[j]));
    }

    const effectCtx = effectCanvas.getContext('2d');
    new Chart(effectCtx, {
      type: 'line',
      data: {
        labels: tData2,
        datasets: [
          {
            label: 'Without TMD',
            data: XnoTMD,
            borderColor: 'red',
            borderDash: [5, 5],
            borderWidth: 2,
            pointRadius: 0
          },
          {
            label: 'With TMD',
            data: XwithTMD,
            borderColor: '#00d4ff',
            borderWidth: 2,
            pointRadius: 0
          }
        ]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { labels: { color: 'white' } }
        },
        scales: {
          x: {
            ticks: { color: 'white' },
            grid: { color: 'rgba(255,255,255,0.1)' },
            title: { display: true, text: 'Time (s)', color: 'white' }
          },
          y: {
            ticks: { color: 'white' },
            grid: { color: 'rgba(255,255,255,0.1)' },
            title: { display: true, text: 'Displacement (m)', color: 'white' }
          }
        }
      }
    });
  }
  const massRatioCanvas = document.getElementById('massRatioChart');
  if (massRatioCanvas) {
    const massRatioSlider = document.getElementById('massRatioSlider');
    const massRatioValue = document.getElementById('massRatioValue');

    function computeMassRatioData(ratio) {
      let mNew = M * ratio;
      let ampData = [];
      omega.forEach(function(w) {
        let a11 = K + k - M * w * w;
        let a12 = -(k);
        let a21 = -(k);
        let a22 = k - mNew * w * w;
        let det = a11 * a22 - a12 * a21;
        let X1 = Math.abs((P0 * a22) / det);
        ampData.push(X1);
      });
      return ampData;
    }

    const massRatioCtx = massRatioCanvas.getContext('2d');
    const massRatioChart = new Chart(massRatioCtx, {
      type: 'line',
      data: {
        labels: omega.map(w => w.toFixed(2)),
        datasets: [
          {
            label: 'Without TMD',
            data: X_noTMD,
            borderColor: 'red',
            borderDash: [5, 5],
            borderWidth: 2,
            pointRadius: 0
          },
          {
            label: 'With TMD',
            data: computeMassRatioData(0.1),
            borderColor: '#00d4ff',
            borderWidth: 2,
            pointRadius: 0
          }
        ]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { labels: { color: 'white' } }
        },
        scales: {
          x: {
            ticks: { color: 'white' },
            grid: { color: 'rgba(255,255,255,0.1)' },
            title: { display: true, text: 'Frequency (rad/s)', color: 'white' }
          },
          y: {
            ticks: { color: 'white' },
            grid: { color: 'rgba(255,255,255,0.1)' },
            title: { display: true, text: 'Amplitude', color: 'white' }
          }
        }
      }
    });

    massRatioSlider.addEventListener('input', function() {
      let ratio = parseFloat(this.value);
      massRatioValue.textContent = ratio.toFixed(2);
      massRatioChart.data.datasets[1].data = computeMassRatioData(ratio);
      massRatioChart.update();
    });
  }
  const dampingCanvas = document.getElementById('dampingChart');
  if (dampingCanvas) {
    const dampingSlider = document.getElementById('dampingSlider');
    const dampingValue = document.getElementById('dampingValue');

    function computeDampingData(cNew) {
      const tData3 = [];
      const X1Data3 = [];
      let state3 = [0, 0, 0, 0];
      const dt3 = 0.01;
      const steps3 = 1000;

      function derivDamping(t, y) {
        let F = 500 * Math.sin(2 * t);
        let dX1 = y[1];
        let dV1 = (1/M) * (F - K*y[0] + cNew*(y[3]-y[1]) + k*(y[2]-y[0]));
        let dX2 = y[3];
        let dV2 = (1/m) * (-cNew*(y[3]-y[1]) - k*(y[2]-y[0]));
        return [dX1, dV1, dX2, dV2];
      }

      for (let i = 0; i < steps3; i++) {
        let t = i * dt3;
        tData3.push(t.toFixed(2));
        X1Data3.push(state3[0]);
        let k1 = derivDamping(t, state3);
        let k2 = derivDamping(t + dt3/2, state3.map((s,j) => s + dt3/2 * k1[j]));
        let k3 = derivDamping(t + dt3/2, state3.map((s,j) => s + dt3/2 * k2[j]));
        let k4 = derivDamping(t + dt3, state3.map((s,j) => s + dt3 * k3[j]));
        state3 = state3.map((s,j) => s + (dt3/6)*(k1[j] + 2*k2[j] + 2*k3[j] + k4[j]));
      }
      return { labels: tData3, data: X1Data3 };
    }

    const dampingCtx = dampingCanvas.getContext('2d');
    const dampingChart = new Chart(dampingCtx, {
      type: 'line',
      data: {
        labels: computeDampingData(1000).labels,
        datasets: [
          {
            label: 'Primary Mass Displacement',
            data: computeDampingData(1000).data,
            borderColor: '#00d4ff',
            borderWidth: 2,
            pointRadius: 0
          }
        ]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { labels: { color: 'white' } }
        },
        scales: {
          x: {
            ticks: { color: 'white' },
            grid: { color: 'rgba(255,255,255,0.1)' },
            title: { display: true, text: 'Time (s)', color: 'white' }
          },
          y: {
            ticks: { color: 'white' },
            grid: { color: 'rgba(255,255,255,0.1)' },
            title: { display: true, text: 'Displacement (m)', color: 'white' }
          }
        }
      }
    });

    dampingSlider.addEventListener('input', function() {
      let cNew = parseFloat(this.value);
      dampingValue.textContent = cNew;
      let result = computeDampingData(cNew);
      dampingChart.data.labels = result.labels;
      dampingChart.data.datasets[0].data = result.data;
      dampingChart.update();
    });
  }
  const sensitivityCanvas = document.getElementById('sensitivityChart');
  if (sensitivityCanvas) {
    const stiffnessSlider = document.getElementById('stiffnessSlider');
    const stiffnessValue = document.getElementById('stiffnessValue');

    function computeSensitivityData(driftPercent) {
      let Knew = K * (1 + driftPercent / 100);
      let ampData = [];
      omega.forEach(function(w) {
        let a11 = Knew + k - M * w * w;
        let a12 = -(k);
        let a21 = -(k);
        let a22 = k - m * w * w;
        let det = a11 * a22 - a12 * a21;
        let X1 = Math.abs((P0 * a22) / det);
        ampData.push(X1);
      });
      return ampData;
    }

    const sensitivityCtx = sensitivityCanvas.getContext('2d');
    const sensitivityChart = new Chart(sensitivityCtx, {
      type: 'line',
      data: {
        labels: omega.map(w => w.toFixed(2)),
        datasets: [
          {
            label: 'Without TMD',
            data: X_noTMD,
            borderColor: 'red',
            borderDash: [5, 5],
            borderWidth: 2,
            pointRadius: 0
          },
          {
            label: 'With TMD (drifted)',
            data: computeSensitivityData(0),
            borderColor: '#00d4ff',
            borderWidth: 2,
            pointRadius: 0
          }
        ]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { labels: { color: 'white' } }
        },
        scales: {
          x: {
            ticks: { color: 'white' },
            grid: { color: 'rgba(255,255,255,0.1)' },
            title: { display: true, text: 'Frequency (rad/s)', color: 'white' }
          },
          y: {
            ticks: { color: 'white' },
            grid: { color: 'rgba(255,255,255,0.1)' },
            title: { display: true, text: 'Amplitude', color: 'white' }
          }
        }
      }
    });

    stiffnessSlider.addEventListener('input', function() {
      let drift = parseFloat(this.value);
      stiffnessValue.textContent = drift;
      sensitivityChart.data.datasets[1].data = computeSensitivityData(drift);
      sensitivityChart.update();
    });
  }
});