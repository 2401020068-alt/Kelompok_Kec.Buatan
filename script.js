// =========================================================================
// BAGIAN 1: DATA GLOBAL (SHARED DATA)
// =========================================================================
const data_2021 = [27.8, 27.7, 28.9, 29.9, 30.3, 30.3, 29.8, 29.5, 29.5, 29.9, 29.4, 28.7];
const data_2022 = [28.2, 28.4, 29.3, 30.0, 30.5, 30.2, 29.9, 29.5, 29.2, 29.3, 29.5, 28.9];
const data_2023 = [27.9, 27.7, 28.0, 29.5, 30.4, 30.3, 29.8, 29.5, 29.6, 30.0, 30.2, 29.1];
const data_2024 = [28.2, 28.9, 29.2, 30.5, 30.7, 30.6, 30.0, 29.7, 29.7, 29.9, 30.0, 29.1];
const data_2025 = [28.0, 27.7, 28.8, 29.7, 30.5, 30.5, 30.0, 29.9];

const suhu_aktual = [...data_2021, ...data_2022, ...data_2023, ...data_2024, ...data_2025];
const bulan_ke = Array.from({length: suhu_aktual.length}, (_, i) => i + 1);

const x_max = Math.max(...bulan_ke);
const x_min = Math.min(...bulan_ke);

// Utility untuk scaling
function scaleX(val) { return (val - x_min) / (x_max - x_min); }

// Utility Features
function createPolyFeatures(x_arr, degree) {
    const X_poly = [];
    for (let i = 0; i < x_arr.length; i++) {
        const row = [1];
        const val = scaleX(x_arr[i]);
        for (let d = 1; d <= degree; d++) row.push(Math.pow(val, d));
        X_poly.push(row);
    }
    return X_poly;
}

// =========================================================================
// BAGIAN 2: LOGIKA LINEAR REGRESSION
// =========================================================================
let linearModel = { slope: 0, intercept: 0 };

function trainLinear() {
    const n = bulan_ke.length;
    let sum_x = 0, sum_y = 0, sum_xy = 0, sum_xx = 0;
    for (let i = 0; i < n; i++) {
        sum_x += bulan_ke[i];
        sum_y += suhu_aktual[i];
        sum_xy += (bulan_ke[i] * suhu_aktual[i]);
        sum_xx += (bulan_ke[i] * bulan_ke[i]);
    }
    const slope = (n * sum_xy - sum_x * sum_y) / (n * sum_xx - sum_x * sum_x);
    const intercept = (sum_y - slope * sum_x) / n;
    linearModel = { slope, intercept };
    renderLinearChart();
}

function renderLinearChart() {
    const scatterData = bulan_ke.map((b, i) => ({ x: b, y: suhu_aktual[i] }));
    const lineData = [
        { x: 1, y: linearModel.slope * 1 + linearModel.intercept },
        { x: bulan_ke.length, y: linearModel.slope * bulan_ke.length + linearModel.intercept }
    ];

    const ctx = document.getElementById('linearChart').getContext('2d');
    new Chart(ctx, {
        type: 'scatter',
        data: {
            datasets: [
                { label: 'Data Aktual', data: scatterData, backgroundColor: 'blue' },
                { type: 'line', label: 'Linear Trend', data: lineData, borderColor: '#27ae60', borderWidth: 3, pointRadius: 0 }
            ]
        },
        options: { 
            responsive: true, 
            maintainAspectRatio: false, 
            scales: { x: { type: 'linear', position: 'bottom', title: {display:true, text:'Bulan ke-n'} } } 
        }
    });
}

function predictLinearUI() {
    const thn = parseInt(document.getElementById('linTahun').value);
    const bln = parseInt(document.getElementById('linBulan').value);
    const bulan_n = ((thn - 2021) * 12) + bln;
    const hasil = (linearModel.slope * bulan_n) + linearModel.intercept;
    
    const div = document.getElementById('resultLinear');
    div.style.display = 'block';
    div.innerHTML = `>> HASIL: ${hasil.toFixed(2)} °C <br><small>(Bulan ke-${bulan_n})</small>`;
}

// =========================================================================
// BAGIAN 3: POLYNOMIAL V1 (FIXED DEGREE 8)
// =========================================================================
let polyTheta1 = null;
const DEGREE_V1 = 8;

function trainPoly1() {
    try {
        const Y = suhu_aktual;
        const X = createPolyFeatures(bulan_ke, DEGREE_V1);
        
        const X_mat = math.matrix(X);
        const Y_mat = math.matrix(Y);
        const XT = math.transpose(X_mat);
        const XT_X = math.multiply(XT, X_mat);
        const XT_X_inv = math.inv(XT_X);
        const XT_Y = math.multiply(XT, Y_mat);
        
        polyTheta1 = math.multiply(XT_X_inv, XT_Y);
        renderPolyChart1();
    } catch (err) {
        console.error(err);
    }
}

function predictPoly1Value(val_raw) {
    if (!polyTheta1) return 0;
    const val = scaleX(val_raw);
    const thetaArr = polyTheta1.toArray();
    let pred = 0;
    let currentPow = 1;
    for(let i=0; i < thetaArr.length; i++){
        pred += currentPow * thetaArr[i];
        currentPow *= val;
    }
    return pred;
}

function renderPolyChart1() {
    const smoothX = [];
    const smoothY = [];
    for (let i = 1; i <= bulan_ke.length; i += 0.5) {
        smoothX.push(i);
        smoothY.push(predictPoly1Value(i));
    }

    const ctx = document.getElementById('polyChart1').getContext('2d');
    new Chart(ctx, {
        type: 'scatter',
        data: {
            datasets: [
                { label: 'Data Aktual', data: bulan_ke.map((b,i)=>({x:b, y:suhu_aktual[i]})), backgroundColor: 'blue' },
                { type: 'line', label: 'Poly V1 (Deg 8)', data: smoothX.map((b,i)=>({x:b, y:smoothY[i]})), borderColor: '#e74c3c', borderWidth: 2, pointRadius: 0, tension: 0.4 }
            ]
        },
        options: { 
            responsive: true, 
            maintainAspectRatio: false, 
            scales: { x: { type: 'linear', position: 'bottom', title:{display:true, text:'Bulan ke-n'} } } 
        }
    });
}

function predictPoly1UI() {
    if(!polyTheta1) return;
    const thn = parseInt(document.getElementById('poly1Tahun').value);
    const bln = parseInt(document.getElementById('poly1Bulan').value);
    const bulan_n = ((thn - 2021) * 12) + bln;
    const hasil = predictPoly1Value(bulan_n);
    const div = document.getElementById('resultPoly1');
    div.style.display = 'block';
    div.innerHTML = `>> HASIL: ${hasil.toFixed(2)} °C <br><small>(Deg 8 | Bulan ke-${bulan_n})</small>`;
}

// =========================================================================
// BAGIAN 4: POLYNOMIAL V2 (SLIDER DEGREE)
// =========================================================================
let polyTheta2 = null;
let polyChartInstance2 = null;
let currentDegreeV2 = 4;

function updatePoly2Degree(val) {
    currentDegreeV2 = parseInt(val);
    document.getElementById('degLabel').innerText = "Degree: " + currentDegreeV2;
    trainPoly2();
    document.getElementById('resultPoly2').style.display = 'none';
}

function trainPoly2() {
    try {
        const Y = suhu_aktual;
        const X = createPolyFeatures(bulan_ke, currentDegreeV2);
        
        const X_mat = math.matrix(X);
        const Y_mat = math.matrix(Y);
        const XT = math.transpose(X_mat);
        const XT_X = math.multiply(XT, X_mat);
        const XT_X_inv = math.inv(XT_X);
        const XT_Y = math.multiply(XT, Y_mat);
        
        polyTheta2 = math.multiply(XT_X_inv, XT_Y);
        
        document.getElementById('poly2Status').innerText = `Model Siap! (Degree ${currentDegreeV2})`;
        document.getElementById('poly2Status').style.color = "green";
        renderPolyChart2();
    } catch (err) {
        console.error(err);
        document.getElementById('poly2Status').innerText = "Error Matrix (Turunkan Degree!)";
        document.getElementById('poly2Status').style.color = "red";
    }
}

function predictPoly2Value(val_raw) {
    if (!polyTheta2) return 0;
    const val = scaleX(val_raw);
    const thetaArr = polyTheta2.toArray();
    let pred = 0;
    let currentPow = 1;
    for(let i=0; i < thetaArr.length; i++){
        pred += currentPow * thetaArr[i];
        currentPow *= val; 
    }
    return pred;
}

function renderPolyChart2() {
    const smoothX = [];
    const smoothY = [];
    const max_view = bulan_ke.length + 12;

    for (let i = 1; i <= max_view; i += 0.5) {
        smoothX.push(i);
        smoothY.push(predictPoly2Value(i));
    }

    const ctx = document.getElementById('polyChart2').getContext('2d');
    if(polyChartInstance2) polyChartInstance2.destroy();

    polyChartInstance2 = new Chart(ctx, {
        type: 'line',
        data: {
            datasets: [
                { label: 'Data Aktual', data: bulan_ke.map((b,i)=>({x:b, y:suhu_aktual[i]})), backgroundColor: 'blue', type: 'scatter' },
                { type: 'line', label: `Poly V2 (Deg ${currentDegreeV2})`, data: smoothX.map((b,i)=>({x:b, y:smoothY[i]})), borderColor: '#e74c3c', borderWidth: 2, pointRadius: 0, tension: 0.4 }
            ]
        },
        options: { 
            responsive: true, 
            maintainAspectRatio: false, 
            scales: { 
                x: { type: 'linear', position: 'bottom', title:{display:true, text:'Bulan ke-n (Termasuk Prediksi)'} },
                y: { title: {display:true, text:'Suhu (°C)'} }
            } 
        }
    });
}

function predictPoly2UI() {
    if(!polyTheta2) return;
    const thn = parseInt(document.getElementById('poly2Tahun').value);
    const bln = parseInt(document.getElementById('poly2Bulan').value);
    const bulan_n = ((thn - 2021) * 12) + bln;
    const hasil = predictPoly2Value(bulan_n);
    const div = document.getElementById('resultPoly2');
    div.style.display = 'block';
    div.innerHTML = `>> HASIL: ${hasil.toFixed(2)} °C <br><small>(Deg ${currentDegreeV2} | Bulan ke-${bulan_n})</small>`;
}

// =========================================================================
// SYSTEM & TABS (Updated for HOME Nav)
// =========================================================================
function switchTab(mode, btnElement) {
    // Sembunyikan semua section
    document.querySelectorAll('.model-section').forEach(el => el.classList.remove('active'));
    
    // Hapus status aktif dari semua tombol
    document.querySelectorAll('.nav-btn').forEach(el => el.classList.remove('active'));

    // Tampilkan section yang dipilih
    if (mode === 'home') {
        document.getElementById('section-home').classList.add('active');
    } else if (mode === 'linear') {
        document.getElementById('section-linear').classList.add('active');
    } else if (mode === 'poly1') {
        document.getElementById('section-poly1').classList.add('active');
    } else if (mode === 'poly2') {
        document.getElementById('section-poly2').classList.add('active');
    }
    
    // Set tombol menjadi aktif
    if(btnElement) {
        btnElement.classList.add('active');
    }
}

window.onload = function() {
    trainLinear();
    trainPoly1();
    trainPoly2();
};