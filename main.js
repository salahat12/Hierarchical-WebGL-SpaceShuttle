var gl;
var shaderProgram;
var matrixStack = [];
var model = mat4.create();
var viewMatrix = mat4.create();
var projectionMatrix = mat4.create();

// Variables for rotation and animation
var shuttleYRotation = 0;
var shuttleXRotation = 0;
var leftWingFlap = 0;
var rightWingFlap = 0;
var rudderRotation = 0;
var isAnimating = false;
var animationTime = 0;

// Shader locations
var uModelMatrix, uViewMatrix, uProjectionMatrix, uColor;
var aPosition;

// Buffer for the cube
var cubeBuffer;
function createShader(gl, type, source) { 
  const sh = gl.createShader(type); 
  gl.shaderSource(sh, source); 
  gl.compileShader(sh); 
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { 
    console.error(gl.getShaderInfoLog(sh)); 
    gl.deleteShader(sh); 
    throw new Error("Shader compile failed"); 
  } 
  return sh; 
}
async function loadShaderSource(path) {
    const response = await fetch(path);
    if (!response.ok) {
        throw new Error("Failed to load shader file: " + path);
    }
    return await response.text();
}


async function initShaders() {
    const vsSource = await loadShaderSource("vertex.glsl");
    const fsSource = await loadShaderSource("fragment.glsl");

    const vs = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(vs, vsSource);
    gl.compileShader(vs);

    const fs = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fs, fsSource);
    gl.compileShader(fs);

    shaderProgram = gl.createProgram();
    gl.attachShader(shaderProgram, vs);
    gl.attachShader(shaderProgram, fs);
    gl.linkProgram(shaderProgram);
    gl.useProgram(shaderProgram);

    aPosition = gl.getAttribLocation(shaderProgram, 'aPosition');
    uModelMatrix = gl.getUniformLocation(shaderProgram, 'uModelMatrix');
    uViewMatrix = gl.getUniformLocation(shaderProgram, 'uViewMatrix');
    uProjectionMatrix = gl.getUniformLocation(shaderProgram, 'uProjectionMatrix');
    uColor = gl.getUniformLocation(shaderProgram, 'uColor');
}

// Function to push matrix
function pushMatrix() {
    var copy = mat4.create();
    mat4.copy(copy, modelMatrix);
    matrixStack.push(copy);
}

// Function to pop matrix
function popMatrix() {
    if (matrixStack.length > 0) {
        modelMatrix = matrixStack.pop();
    }
}

// Function to draw a cube
function drawCube(color) {
    gl.uniformMatrix4fv(uModelMatrix, false, modelMatrix);
    gl.uniform3fv(uColor, color);
    
    gl.bindBuffer(gl.ARRAY_BUFFER, cubeBuffer);
    gl.vertexAttribPointer(aPosition, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(aPosition);
    
    gl.drawArrays(gl.TRIANGLES, 0, 36);
}

// Function to apply Scale, Rotate, Translate (SRT)
function applySRT(tx, ty, tz, rx, ry, rz, sx, sy, sz) {
    mat4.translate(modelMatrix, modelMatrix, [tx, ty, tz]);
    if (ry != 0) mat4.rotateY(modelMatrix, modelMatrix, ry * Math.PI / 180);
    if (rx != 0) mat4.rotateX(modelMatrix, modelMatrix, rx * Math.PI / 180);
    if (rz != 0) mat4.rotateZ(modelMatrix, modelMatrix, rz * Math.PI / 180);
    mat4.scale(modelMatrix, modelMatrix, [sx, sy, sz]);
}

// The main function to draw the shuttle
function drawSpaceShuttle() {
    // Colors - Made them a bit more distinct
    var white = [0.95, 0.95, 0.95];
    var gray = [0.7, 0.7, 0.7];
    var flapColor = [0.4, 0.4, 0.5]; // Distinct color for moving parts
    var black = [0.1, 0.1, 0.1];
    var orange = [1.0, 0.4, 0.0];

    mat4.identity(modelMatrix);
    
    // Global rotation
    mat4.rotateY(modelMatrix, modelMatrix, shuttleYRotation * Math.PI / 180);
    mat4.rotateX(modelMatrix, modelMatrix, shuttleXRotation * Math.PI / 180);
    
    // 1. Main Body
    pushMatrix();
    applySRT(0, 0, 0, 0, 0, 0, 1.2, 1.0, 4.0);
    drawCube(white);
    popMatrix();
    
    // 2. Cockpit
    pushMatrix();
    applySRT(0, 0.3, 2.2, 0, 0, 0, 0.8, 0.6, 0.8);
    drawCube(white);
    popMatrix();
    
    // 3. Windows
    pushMatrix();
    applySRT(0, 0.5, 2.3, 0, 0, 0, 0.6, 0.2, 0.4);
    drawCube(black);
    popMatrix();
    
    // 4. Left Wing (Static part)
    pushMatrix();
    applySRT(-1.5, -0.2, 0, 0, 0, -5, 2.0, 0.1, 1.5);
    drawCube(gray);
    popMatrix();
    
    // 5. Left Wing Flap (Moving part)
    // We move the pivot point to the back of the wing
    pushMatrix();
    mat4.translate(modelMatrix, modelMatrix, [-1.5, -0.2, -1.0]); // Position at back of wing
    mat4.rotateX(modelMatrix, modelMatrix, leftWingFlap * Math.PI / 180); // Rotate
    mat4.translate(modelMatrix, modelMatrix, [0, 0, -0.4]); // Offset so it rotates from edge
    mat4.scale(modelMatrix, modelMatrix, [1.8, 0.15, 0.8]); // Scale
    drawCube(flapColor);
    popMatrix();
    
    // 6. Right Wing (Static part)
    pushMatrix();
    applySRT(1.5, -0.2, 0, 0, 0, 5, 2.0, 0.1, 1.5);
    drawCube(gray);
    popMatrix();
    
    // 7. Right Wing Flap (Moving part)
    pushMatrix();
    mat4.translate(modelMatrix, modelMatrix, [1.5, -0.2, -1.0]); // Position at back of wing
    mat4.rotateX(modelMatrix, modelMatrix, rightWingFlap * Math.PI / 180); // Rotate
    mat4.translate(modelMatrix, modelMatrix, [0, 0, -0.4]); // Offset so it rotates from edge
    mat4.scale(modelMatrix, modelMatrix, [1.8, 0.15, 0.8]); // Scale
    drawCube(flapColor);
    popMatrix();
    
    // 8. Vertical Tail
    pushMatrix();
    applySRT(0, 1.0, -1.2, 0, 0, 0, 0.1, 1.5, 1.0);
    drawCube(gray);
    popMatrix();
    
    // 9. Rudder (Moving part of tail)
    pushMatrix();
    mat4.translate(modelMatrix, modelMatrix, [0, 1.2, -1.7]); // Position at back of tail
    mat4.rotateY(modelMatrix, modelMatrix, rudderRotation * Math.PI / 180);
    mat4.translate(modelMatrix, modelMatrix, [0, 0, -0.2]); // Offset for pivot
    mat4.scale(modelMatrix, modelMatrix, [0.08, 1.2, 0.5]);
    drawCube(flapColor);
    popMatrix();
    
    // 10. Engine
    pushMatrix();
    applySRT(0, 0, -2.2, 0, 0, 0, 0.7, 0.7, 0.6);
    drawCube(black);
    popMatrix();
    
    // Engine Fire
    if (isAnimating) {
        var fireScale = 1.0 + 0.3 * Math.sin(animationTime * 15);
        pushMatrix();
        applySRT(0, 0, -2.7, 0, 0, 0, 0.5 * fireScale, 0.5 * fireScale, 0.5);
        drawCube(orange);
        popMatrix();
    }
}

function initCube() {
    var vertices = new Float32Array([
        -0.5, -0.5,  0.5,   0.5, -0.5,  0.5,   0.5,  0.5,  0.5,
        -0.5, -0.5,  0.5,   0.5,  0.5,  0.5,  -0.5,  0.5,  0.5,
        -0.5, -0.5, -0.5,  -0.5,  0.5, -0.5,   0.5,  0.5, -0.5,
        -0.5, -0.5, -0.5,   0.5,  0.5, -0.5,   0.5, -0.5, -0.5,
        -0.5,  0.5, -0.5,  -0.5,  0.5,  0.5,   0.5,  0.5,  0.5,
        -0.5,  0.5, -0.5,   0.5,  0.5,  0.5,   0.5,  0.5, -0.5,
        -0.5, -0.5, -0.5,   0.5, -0.5, -0.5,   0.5, -0.5,  0.5,
        -0.5, -0.5, -0.5,   0.5, -0.5,  0.5,  -0.5, -0.5,  0.5,
         0.5, -0.5, -0.5,   0.5,  0.5, -0.5,   0.5,  0.5,  0.5,
         0.5, -0.5, -0.5,   0.5,  0.5,  0.5,   0.5, -0.5,  0.5,
        -0.5, -0.5, -0.5,  -0.5, -0.5,  0.5,  -0.5,  0.5,  0.5,
        -0.5, -0.5, -0.5,  -0.5,  0.5,  0.5,  -0.5,  0.5, -0.5
    ]);
    cubeBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, cubeBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
}

function render() {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    mat4.lookAt(viewMatrix, [7, 5, 9], [0, 0, 0], [0, 1, 0]);
    mat4.perspective(projectionMatrix, 45 * Math.PI / 180, gl.canvas.width / gl.canvas.height, 0.1, 100.0);
    gl.uniformMatrix4fv(uViewMatrix, false, viewMatrix);
    gl.uniformMatrix4fv(uProjectionMatrix, false, projectionMatrix);
    drawSpaceShuttle();
}

function animate() {
    if (isAnimating) {
        animationTime += 0.02;
        
        // Make movements more obvious
        shuttleYRotation += 0.3;
        leftWingFlap = 25 * Math.sin(animationTime * 3); // Increased angle to 25
        rightWingFlap = 25 * Math.sin(animationTime * 3);
        rudderRotation = 20 * Math.sin(animationTime * 2);
        
        document.getElementById('shuttleYRotation').value = shuttleYRotation % 360;
        document.getElementById('leftWingFlap').value = leftWingFlap;
        document.getElementById('rightWingFlap').value = rightWingFlap;
        document.getElementById('rudderRotation').value = rudderRotation;
        
       document.getElementById('shuttleYVal').textContent = Math.round(shuttleYRotation % 360);
        document.getElementById('leftWingVal').textContent = Math.round(leftWingFlap);
        document.getElementById('rightWingVal').textContent = Math.round(rightWingFlap);
        document.getElementById('rudderVal').textContent = Math.round(rudderRotation);
    }
    render();
    requestAnimationFrame(animate);
}

window.onload = async function() {
    var canvas = document.getElementById('glCanvas');
    gl = canvas.getContext('webgl');
    if (!gl) {
        alert("WebGL not working!");
        return;
    }
    
    gl.clearColor(0.05, 0.05, 0.15, 1.0); // Slightly lighter space background
    gl.enable(gl.DEPTH_TEST);
    await initShaders();
    
    // var vsSource = document.getElementById('vertex-shader').text;
    // var fsSource = document.getElementById('fragment-shader').text;
    
    // var vs = gl.createShader(gl.VERTEX_SHADER);
    // gl.shaderSource(vs, vsSource);
    // gl.compileShader(vs);
    
    // var fs = gl.createShader(gl.FRAGMENT_SHADER);
    // gl.shaderSource(fs, fsSource);
    // gl.compileShader(fs);
    
    // shaderProgram = gl.createProgram();
    // gl.attachShader(shaderProgram, vs);
    // gl.attachShader(shaderProgram, fs);
    // gl.linkProgram(shaderProgram);
    // gl.useProgram(shaderProgram);
    
    aPosition = gl.getAttribLocation(shaderProgram, 'aPosition');
    uModelMatrix = gl.getUniformLocation(shaderProgram, 'uModelMatrix');
    uViewMatrix = gl.getUniformLocation(shaderProgram, 'uViewMatrix');
    uProjectionMatrix = gl.getUniformLocation(shaderProgram, 'uProjectionMatrix');
    uColor = gl.getUniformLocation(shaderProgram, 'uColor');
    
    initCube();
    
    document.getElementById('shuttleYRotation').oninput = function() {
        shuttleYRotation = this.value;
        document.getElementById('shuttleYVal').textContent = this.value;
    };
    document.getElementById('shuttleXRotation').oninput = function() {
        shuttleXRotation = this.value;
        document.getElementById('shuttleXVal').textContent = this.value;
    };
    document.getElementById('leftWingFlap').oninput = function() {
        leftWingFlap = this.value;
        document.getElementById('leftWingVal').textContent = this.value;
    };
    document.getElementById('rightWingFlap').oninput = function() {
        rightWingFlap = this.value;
        document.getElementById('rightWingVal').textContent = this.value;
    };
    document.getElementById('rudderRotation').oninput = function() {
        rudderRotation = this.value;
        document.getElementById('rudderVal').textContent = this.value;
    };
    document.getElementById('animateBtn').onclick = function() {
        isAnimating = !isAnimating;
        this.textContent = isAnimating ? "Stop Animation" : "Start Animation";
    };
    
    animate();
};