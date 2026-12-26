if (!isSecureContext) alert("NFM will not run outside of secure context!!! please use localhost or a server with HTTPS!!!")
// name ideas! MagicCars, MagicNFM, Need for Magic
// mtouch = carIsGrounded
// cd. = carDefinitun.
rel1 = 0;
rel2 = 0;
fixCentreOfGravityForCars = true;
var forceRedBrakeLights = true; // Forces brake lights to emit pure red light
var checkpointPolyGlow = true; // Set to true to re-enable next-checkpoint glow on polygons
stageLightsOn = false;
NFMWheels = false;
swapRotationAndY = false;
stagePieceIDCustomStart = false;
reLitPowerLoss = false;
calcDamageWithTris = false;
var crashExaggeration = 2.0;

window.pixelScale = 2.0; // 1 = native CSS res, 1.5 = ~1120x700, 2 = 2x2 pixel blocks (4x fewer pixels)
window.inputScaleX = 1;
window.inputScaleY = 1;

var useClassicScrollingBackground = true; 
var classicBgImageSrc = "data/track.jpg"; 
var classicBgTint = [1.0, 1.0, 1.0]; 

// ADDED SPEED VARIABLE: Positive = Scrolls Left. Negative = Scrolls Right!
var classicBgScrollSpeed = 0.0075; 

var classicBgTexture = null;
var classicBgLoaded = false;
var classicBgScroll = 0.0;
var bgQuadVBuf = null;

// --- CASCADED RAYCAST SHADOW SETTINGS ---
window.useRaycastShadows = true;
window.shadowResolution = 1024;   // 1024x1024 is plenty now that we have two cascades!
window.shadowAreaNear = 180.0;	// Ultra-crisp High-Res box (follows the car tightly)
window.shadowAreaFar = 2000.0;	 // Massive Low-Res box (covers the surrounding track)
window.shadowDarkness = 0.55; 
window.enableSelfShadows = false; 

window.shadowFBONear = null; window.shadowMapNear = null;
window.shadowFBOFar = null;  window.shadowMapFar = null;
window.isShadowPass = false;
window.activeLightViewMatrix = null;
window.uLightSpaceMatrixNear = null;
window.uLightSpaceMatrixFar = null;

// Controls wheel roundness! NFM Classic = 6, Smooth = 16
window.WHEEL_SEGMENTS = 10;
/* ----- original modded files by Kirtide, HD textures by Maxine, further maddened by dmack6464 ----- */

// --- COLLISION DEBUG TOGGLE ---
window.DEBUG_COLLISIONS = false;
window.addEventListener('keydown', function(e) {
	if (e.key.toLowerCase() === 'c') {
		window.DEBUG_COLLISIONS = !window.DEBUG_COLLISIONS;
		console.log("Collision Debug View: " + window.DEBUG_COLLISIONS);
	}
});


if (typeof customConfigLoaded === 'undefined') {
	/* global variables! */
	var gamePlaysItself = false;
	var FOV = 60; //default 55 (will always default to 55 on mobile devices!)
	var HDTextures = false;
	var monoMusic = false;
	var practiceGame = false;
	var nfm1 = false;
	var carsCanFly = false; //launch your car off a jump and hit shift + spacebar
	var gravity = 0.7;
	var instantRaceStart = false;
	var instantCarSelect = true;
	var requireHandbrakeForStunts = "auto";
	var defaultPowerLevel = 98; //when the game starts, everyone's power level will be this value (default 98)
	var maxPower = 98; //default 98, modified default is 120
	var powerPinnedHigh = 200; //default 200, modified is 400
	var powerPinnedLow = 100; //default 100, modified is 300
}
loadTheMusic(); //defined in madloader, should only be run when monoMusic is defined!
init();


// --- MASTER LOOP & LERP UTILITIES ---
window.smoothRendering = false; // nobody reads the code, so what if i add secret smooth fps?
window.targetFPS = 60; // Set to 0 to uncap
dynamicFOV = true;
//gamePlaysItself = true;

noEndScreenFade = true;

//dont interact with these defaults
tipsAlwaysEnabled = true;
animateCrashes = true;
carSelectSmoke = false;
handBrakeStunt = [];
flyingCars = false;
lbL = false;
lbR = false;
newStageUp = false;
newStageDown = false;
newCarUp = false;
newCarDown = false;
hotStart = false;
oldSpeed = 0;
speedDifference = 0;

/*
nothing must pass this line...
unless it is well defined...
you just have to be resigned...
you're crashing by design!!!
*/

// Global Map of all standard Stage Pieces
window.stagePieceNames = [
	"road", "froad", "twister2", "twister1", "turn", "offroad", "bumproad", "offturn", 
	"nroad", "nturn", "roblend", "noblend", "rnblend", "roadend", "offroadend", "hpground", 
	"ramp30", "cramp35", "dramp15", "dhilo15", "slide10", "takeoff", "sramp22", "offbump", 
	"offramp", "sofframp", "halfpipe", "spikes", "rail", "thewall", "checkpoint", "fixpoint", 
	"offcheckpoint", "sideoff", "bsideoff", "uprise", "riseroad", "sroad", "soffroad", "tside", 
	"launchpad", "takeoff", "speedramp", "offhill", "slider", "uphill", "roll1", "roll2", 
	"roll3", "roll4", "roll5", "roll6", "opile1", "opile2", "aircheckpoint", "tree1", "tree2", 
	"tree3", "tree4", "tree5", "tree6", "tree7", "tree8", "cac1", "cac2", "cac3"
];
// --- MODERN STRING-BASED STAGE PIECE PARSER ---
function parseStagePieceId(val, fallbackId) {
	if (!val) return 0;
	var str = val.trim();
	
	// If it's a pure number, treat it as the classic NFM ID (minus 10)
	if (!isNaN(Number(str))) {
		return parseInt(str) - 10;
	}
	
	// Otherwise, it's a string name. Strip folder prefixes (e.g. "nfm2/sroad" -> "sroad")
	if (str.indexOf('/') !== -1) str = str.substring(str.lastIndexOf('/') + 1);
	
	// Strip file extensions if they included them (e.g. "sroad.rad" -> "sroad")
	if (str.indexOf('.') !== -1) str = str.split('.')[0];
	
	var idx = window.stagePieceNames.indexOf(str.toLowerCase());
	return idx !== -1 ? idx : (fallbackId || 0); // Safely fallback! // Default to 'road' (0) if missing to prevent game crashes!
}

function onChipTuneLoaded() { //this function is a callback modded into chiptune3 / (mono-output), apparently it lacks
	if (stageMusicPlaying) {  //a callback function when the music is ready to play...
		//console.log("loaded!");
		window.chiptune.setVol(stageSoundTrackVolume); //this is all wayyyyy less scuffed than the horrific solution
		window.chiptune.setTempo(stageSoundTrackTempo);//i was cooking up....
		window.chiptune.setPitch(stageSoundTrackPitch);
	} else {
		window.chiptune.setVol(0.9); //main menu music is controlled here now..?
	}
}

function triggerCustomStageReload() {
	if (typeof stopstagetrack === 'function') stopstagetrack();
	
	// Force the engine to instantly jump back to the loading screen to rebuild the stage!
	stageload = -1;
	flkun = 1;
	gameState = 3; 
}

function clearCustomStageData() {
	window.customStageText = null;
	if (window.customMusicURL) {
		URL.revokeObjectURL(window.customMusicURL); // Prevent memory leaks
		window.customMusicURL = null;
	}
}

// Initialize the global 2D array to hold the procedural meshes
window.proceduralDust = [];
for (var i = 0; i < 9; i++) window.proceduralDust[i] = [];

// --- DYNAMIC POLYGON DUST GENERATOR ---
// Generates soft, textureless volumetric puffs using Radial Vertex Alpha!
function generateDynamicDust(r, g, b) {
	var hsl = rgbToHsl(r, g, b);
	hsl[2] *= 1.2; // Boost brightness for the dirt
	if (hsl[2] > 1) hsl[2] = 1;
	var dirtRgb = hslToRgb(hsl[0], hsl[1], hsl[2]);

	// Helper to generate a soft procedural puff
	function createPuff(rC, gC, bC, maxAlpha) {
		var mesh = newrad3D();
		var verts = [], colors = [], norms = [], indices = [];
		var size = 3.0; // The physical radius of the dust polygon
		
		// 1. Center Vertex (Holds the max opacity)
		verts.push(0, 0, 0);
		colors.push(rC/255, gC/255, bC/255, maxAlpha);
		norms.push(0, 0, 1);
		
		// 2. Outer Vertices (100% Transparent to create a soft, faded edge!)
		var numSegments = 8;
		for(var i=0; i<numSegments; i++) {
			var angle = i * Math.PI * 2 / numSegments;
			verts.push(Math.cos(angle) * size, Math.sin(angle) * size, 0);
			colors.push(rC/255, gC/255, bC/255, 0.0); 
			norms.push(0, 0, 1);
		}
		
		// 3. Triangulate the Octagon
		for(var i=1; i<=numSegments; i++) {
			var next = (i % numSegments) + 1;
			indices.push(0, i, next);
		}
		
		mesh.vbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
		mesh.cbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, mesh.cbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(colors), gl.STATIC_DRAW);
		mesh.nbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, mesh.nbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(norms), gl.STATIC_DRAW);
		mesh.ibuf = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.ibuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
		
		mesh.ni = indices.length;
		mesh.alpha = 1;	   // Enable standard transparency blending
		mesh.ownshade = true; // Use unlit flat shading (bypasses 3D car shadows)
		mesh.isParticle = true; // Tells the GPU this is NOT a car window!
		mesh.loaded = 1;
		return mesh;
	}

	for (var i = 0; i < 9; i++) {
		for (var j = 0; j < 5; j++) {
			// Delete old buffers to prevent memory leaks during live color changes!
			var old = window.proceduralDust[i][j];
			if (old && old.loaded) {
				gl.deleteBuffer(old.vbuf); gl.deleteBuffer(old.cbuf);
				gl.deleteBuffer(old.nbuf); gl.deleteBuffer(old.ibuf);
			}

			if (i < 3) {
				// Standard White/Gray Smoke (0-2)
				var alpha = 0.2 - (j * 0.1);
				window.proceduralDust[i][j] = createPuff(192, 192, 192, alpha);
			} else if (i < 6) {
				// Skidding Smoke (3-5)
				var alpha = (5 - j) / 5.0;
				window.proceduralDust[i][j] = createPuff(228, 217, 192, alpha);
			} else {
				// Off-Road Dirt (6-8)
				var alpha = 0.4 - (j * 0.15);
				window.proceduralDust[i][j] = createPuff(dirtRgb[0], dirtRgb[1], dirtRgb[2], alpha);
			}
		}
	}
}

function initShadows() {
	if (window.shadowFBONear) return;
	var ext = gl.getExtension('WEBGL_depth_texture');
	if (!ext) { console.warn("Depth textures not supported!"); window.useRaycastShadows = false; return; }

	function createCascade() {
		var tex = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT, window.shadowResolution, window.shadowResolution, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

		var fbo = gl.createFramebuffer();
		gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);

		var dummyColor = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, dummyColor);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, window.shadowResolution, window.shadowResolution, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, dummyColor, 0);
		return {fbo: fbo, tex: tex};
	}
	
	var near = createCascade();
	window.shadowFBONear = near.fbo; window.shadowMapNear = near.tex;
	
	var far = createCascade();
	window.shadowFBOFar = far.fbo; window.shadowMapFar = far.tex;
	
	gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}

function pulseSky() { //does nothing right now, potential experiements in the future?
	stageSky = [0,0,0];
	skytexture(stageSky, stageFog, stageClouds, stageCloudsType);
}

window.updateEnvironment = function(args) {
	window.changeStageColors(
		args.ground, 
		args.polys, 
		args.sky, 
		args.fog, 
		args.clouds, 
		args.snap, 
		args.lightDir, 
		args.fogDist
	);
}; //example: window.updateEnvironment({ fog: [100, 100, 100], fogDist: 4000 });

function seamlessLoad() {
	if (newCarDown) {
		newCarDown = false;
		hotStart = true;
		if (sel[0] >= 1) sel[0]--;
		engsource.loop = false;
		engstarted = false;
		loadeng(sel[0]);
		inishcars();
		setwheelspos();
		if (!window.useRaycastShadows) shadoworks();
	}
	if (newCarUp) {
		newCarUp = false;
		hotStart = true;
		if (sel[0] <= 17) sel[0]++;
		engsource.loop = false;
		engstarted = false;
		loadeng(sel[0]);
		inishcars();
		setwheelspos();
		if (!window.useRaycastShadows) shadoworks();
	}
	if (newStageDown) {
		newStageDown = false;
		cp.stage--;
		stageloadtyp = 2;
		loadstage();
		window.chiptune.stop();
		playStageMusic();
	}
}

function firstTimeLoaded() {
	//stub for future me...
}

function GoBackVarFix() { /* why does this work? why is it even broken?????? */
	snap = [0, -0.05, 0.6];
	var fogc = [0, 0, 0];
	var lvx = 0,
	lvy = 0.866,
	lvz = -0.5;
	var fogdist = 10700;
	setworld(snap, fogc, lvx, lvy, lvz, fogdist);
	gameState = 2;
	rd.fillStyle = "#FFFFFF";
	rd.fillRect(0, 0, canw, canh);
}
	
				

if (requireHandbrakeForStunts == "auto") {
	if ("ontouchstart" in document.documentElement) {//this is the same check isphone uses
		requireHandbrakeForStunts = false;
	} else {
		requireHandbrakeForStunts = true;
	}
}

if ("ontouchstart" in document.documentElement) {//this is the same check isphone uses
	FOV = 55; //I'm deciding to make the field of view always the game default on mobile devices, lmk if this is a good shout
}

if (HDTextures) {
	var textureResolution = 1024;
} else {
	var textureResolution = 256;
}

if (gamePlaysItself) {
	playerAIBit = 0;
} else {
	playerAIBit = 1;
}

numberOfCars = 6;
if (nfm1) numberOfCars = 4;
if (practiceGame) numberOfCars = 1;
ncars = numberOfCars;


//gamecode start
var programInfo = [];
function newparticle() {
	return {
		loaded: 0,
		x: 0,
		y: 0,
		z: 0,
		mat: null,
		ni: 0,
		alpha: false,
		copyonly: false
	};
}
function loadparticle(file, rad) {
	rad.loaded = 0;
	var rawFile = new XMLHttpRequest();
	rawFile.open("GET", file, true);
	rawFile.onreadystatechange = function () {
		if (rawFile.readyState === 4) {
			if (rawFile.status === 200 || rawFile.status == 0) {
				var allText = rawFile.responseText;
				var readlines = allText.split('\n');
				var copyvert = false;
				var indice = [];
				var vert = [];
				var gradetyp = 0;
				var cgr = [255, 255, 0, 255, 255, 0, 0, 255];
				var scale = 1;
				var mid = [0, 0, 0];
				for (var i = 0; i < readlines.length; i++) {
					var line = readlines[i].trim();
					if (strtsWith(line, "scale")) {
						scale = getFloatValue("scale", line, 0);
					}
					if (strtsWith(line, "copyonly()")) {
						rad.copyonly = true;
					}
					if (strtsWith(line, "copyvert()")) {
						copyvert = true;
					}
					if (strtsWith(line, "midx")) {
						mid[0] = (getFloatValue("midx", line, 0) * scale);
					}
					if (strtsWith(line, "midy")) {
						mid[1] = (getFloatValue("midy", line, 0) * scale);
					}
					if (strtsWith(line, "midz")) {
						mid[2] = (getFloatValue("midz", line, 0) * scale);
					}
					if (strtsWith(line, "enableAlpha()")) {
						rad.alpha = true;
					}
					if (strtsWith(line, "xgrade")) {
						gradetyp = 0;
						for (var k = 0; k < 8; k++) {
							cgr[k] = getIntValue("xgrade", line, k);
						}
					}
					if (strtsWith(line, "ygrade")) {
						gradetyp = 1;
						for (var k = 0; k < 8; k++) {
							cgr[k] = getIntValue("ygrade", line, k);
						}
					}
					if (strtsWith(line, "zgrade")) {
						gradetyp = 2;
						for (var k = 0; k < 8; k++) {
							cgr[k] = getIntValue("zgrade", line, k);
						}
					}
					if (line.indexOf("v(") != -1) {
						line = line.substring(2, line.indexOf(")v"));
						var arr = line.split(',');
						for (var k = 0; k < arr.length; k++) {
							vert[k] = parseFloat(arr[k]);
						}
						if (rad.copyonly || copyvert) {
							rad.vert = vert;
						}
					}
					if (line.indexOf("p(") != -1) {
						line = line.substring(2, line.indexOf(")p"));
						var arr = line.split(',');
						for (var k = 0; k < arr.length; k++) {
							indice[k] = parseInt(arr[k]);
						}
						if (rad.copyonly) {
							rad.indice = indice;
						}
					}
				}
				if (!rad.copyonly) {
					rad.ni = indice.length;
					if (scale != 1) {
						for (var i = 0; i < vert.length; i++) {
							vert[i] *= scale;
						}
					}
					rad.vbuf = gl.createBuffer();
					gl.bindBuffer(gl.ARRAY_BUFFER, rad.vbuf);
					gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vert), gl.STATIC_DRAW);
					var col = [];
					for (var i = 0; i < (vert.length / 3); i++) {
						var shf = 0;
						if (gradetyp <= 2) {
							if (vert[((i * 3) + gradetyp)] < mid[gradetyp]) {
								shf = 4;
							}
						}
						for (var k = 0; k < 4; k++) {
							col[((i * 4) + k)] = (cgr[(shf + k)] / 255);
						}
					}
					rad.cbuf = gl.createBuffer();
					gl.bindBuffer(gl.ARRAY_BUFFER, rad.cbuf);
					gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(col), gl.STATIC_DRAW);
					rad.ibuf = gl.createBuffer();
					gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, rad.ibuf);
					gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indice), gl.STATIC_DRAW);
					rad.mat = mat4.create();
				}
				rad.loaded = 1;
			}
		}
	};
	rawFile.send(null);
}
function newrad3D() {
	return {
		loaded: 0,
		x: 0,
		y: 0,
		z: 0,
		mat: null,
		ont: 0,
		ni: 0,
		nt: 0,
		tgn: 0,
		alpha: 0,
		ownlight: false,
		ownshade: false
	};
}


function loadXRad(file, rad, isStagePiece, isCheckpoint, carID) {
	rad.loaded = 0;
	rad.wallDepthTolerance = 20; // Default collision depth
	rad.skid = -1; // Default to -1

	var rawFile = new XMLHttpRequest();
	rawFile.open("GET", file, true);
	
	rawFile.onreadystatechange = function () {
		if (rawFile.readyState === 4 && (rawFile.status === 200 || rawFile.status === 0)) {
			var lines = rawFile.responseText.split('\n');
			
			var raw_verts = [];
			var raw_smooth_norms = [];
			
			var webgl_verts = [];
			var webgl_norms = [];
			var webgl_colors = [];
			var webgl_dark_colors = [];
			var webgl_indices = [];
			var webgl_edgeIndices = [];
			var webgl_edgeColors = [];
			
			var current_color = [0.5, 0.5, 0.5, 1.0];
			var current_normal = [0, 1, 0];
			var has_group_normal = false;
			var webgl_vert_count = 0;
			var hasStonecold = false;
			var hasRoadProperty = false;
			
			// --- NEW VARIABLES FOR LEGACY WHEELS ---
			rad.legacyWheels = [];
			var currentRims = { r: 150, g: 150, b: 150, size: 30, depth: 10 };
			var currentGwgr = 40;
			var f = 1.0, f1 = 1.0, scaleX = 1.0, scaleY = 1.0, scaleZ = 1.0;
			
			rad.bx = 0; rad.by = 0; rad.bz = 0; rad.colrad = 0; rad.alpha = 0;

			for (var i = 0; i < lines.length; i++) {
				var line = lines[i].trim();
				if (!line || line.startsWith("#")) continue;

				if (line.startsWith("author(")) {
					if (!isStagePiece) {
						var authorString = line.substring(line.indexOf("(") + 1, line.lastIndexOf(")"));
						if (!carDefinition.author) carDefinition.author = [];
						carDefinition.author[carID] = authorString;
					}
				} else if (line === "road()") {
					hasRoadProperty = true;
				}  else if (line === "stonecold" || line === "newstone") {
					hasStonecold = true;
				}  else if (line.startsWith("strictshader()")) {
					rad.strictShader = true;
				} else if (line.startsWith("dam()")) {
					rad.dam = 3;
				} else if (line.startsWith("skid(")) {
					rad.skid = parseInt(line.substring(5, line.indexOf(")")));
				} else if (line.startsWith("skid")) {
					var val = line.substring(4).replace(/[()]/g, '');
					if (val) rad.skid = parseInt(val);
				} else if (line.startsWith("v(")) {
					var parts = line.substring(2, line.indexOf(")")).split(",");
					raw_verts.push([parseFloat(parts[0]), parseFloat(parts[1]), parseFloat(parts[2])]);
					if (parts.length >= 6) {
						raw_smooth_norms.push([parseFloat(parts[3]), parseFloat(parts[4]), parseFloat(parts[5])]);
					} else {
						raw_smooth_norms.push(null);
					}
				} else if (line === "<p>" || line === "[p]") {
					current_color = [0.5, 0.5, 0.5, 1.0];
					current_normal = [0, 1, 0];
					has_group_normal = false;
				} else if (line.startsWith("c(")) {
					var parts = line.substring(2, line.indexOf(")")).split(",");
					current_color = [
						parseInt(parts[0]) / 255.0,
						parseInt(parts[1]) / 255.0,
						parseInt(parts[2]) / 255.0,
						(parts.length > 3 ? parseInt(parts[3]) / 255.0 : 1.0)
					];
					if (current_color[3] < 1.0) rad.alpha = 1;
					//current_color[3] = 1.0; //disable glass
				} else if (line.startsWith("n(")) {
					var parts = line.substring(2, line.indexOf(")")).split(",");
					current_normal = [parseFloat(parts[0]), parseFloat(parts[1]), parseFloat(parts[2])];
					has_group_normal = true;
				} else if (line.startsWith("t(")) {
					var parts = line.substring(2, line.indexOf(")")).split(",");
					var i0 = parseInt(parts[0]), i1 = parseInt(parts[1]), i2 = parseInt(parts[2]);
					var out_type = parseInt(parts[3] || "1");
					var mask = parseInt(parts[4] || "0");

					var nScale = 1.0;
					if (out_type === 2) nScale = 2.0;	   // Decal
					else if (out_type === 3) nScale = 3.0;  // Headlight
					else if (out_type === 4) nScale = 4.0;  // BrakeLight
					else if (out_type === 13) nScale = 13.0;// Gr13
					else if (out_type === 18) nScale = 18.0;// Gr18

					function pushVert(idx) {
						var rv = raw_verts[idx];
						
						// Apply engine coordinate flip and 0.1 scale ONLY
						var vx = -rv[0] * 0.1;
						var vy = -rv[1] * 0.1;
						var vz = rv[2] * 0.1;

						var nx, ny, nz;
						if (has_group_normal) {
							nx = current_normal[0] * nScale;
							ny = current_normal[1] * nScale;
							nz = current_normal[2] * nScale;
						} else if (raw_smooth_norms[idx]) {
							nx = raw_smooth_norms[idx][0] * nScale;
							ny = raw_smooth_norms[idx][1] * nScale;
							nz = raw_smooth_norms[idx][2] * nScale;
						} else {
							nx = 0; ny = nScale; nz = 0;
						}

						webgl_verts.push(vx, vy, vz);
						webgl_norms.push(nx, ny, nz);
						webgl_colors.push(...current_color);
						
						// --- NEW EXPLICIT LIGHT CHECK ---
						// Use the exact out_type tag from the file instead of guessing from normal lengths!
						var isLight = (out_type === 3 || out_type === 4);
						//var darkenFactor = hasStonecold ? 0.95 : (isLight ? 0.75 : 0.0);
						
						var darkenFactor = 0.0;
						if (isStagePiece) {
							//darkenFactor = hasStonecold ? 1.0 : 0.95;
							if ((hasStonecold) && (hasRoadProperty)) {
								darkenFactor = 0.92;
							} else {
								//darkenFactor = 1.0;
								darkenFactor = 0.92; //this is until all models are updated with road()
							}
						}
						if (isLight) darkenFactor = 0.8;
						if ((isLight) && (!isStagePiece)) darkenFactor = 0.60;
						
						webgl_dark_colors.push(current_color[0] * darkenFactor, current_color[1] * darkenFactor, current_color[2] * darkenFactor, 1.0);
						
						var tcrad = Math.sqrt(vx * vx + vy * vy + vz * vz);
						if (tcrad > rad.colrad) rad.colrad = tcrad;
						if (Math.abs(vx) > rad.bx) rad.bx = Math.abs(vx);
						
						// Apply padding for Stage Pieces to ensure physics triggers
						var by_limit = Math.abs(vy);
						if (isStagePiece) {
							by_limit += rad.wallDepthTolerance;
						}
						if (by_limit > rad.by) rad.by = by_limit;
						
						if (Math.abs(vz) > rad.bz) rad.bz = Math.abs(vz);

						return webgl_vert_count++;
					}

					var w0 = pushVert(i0);
					var w1 = pushVert(i1);
					var w2 = pushVert(i2);
					webgl_indices.push(w0, w1, w2);

					if (out_type !== 0) {
						if (mask & 1) webgl_edgeIndices.push(w0, w1);
						if (mask & 2) webgl_edgeIndices.push(w1, w2);
						if (mask & 4) webgl_edgeIndices.push(w2, w0);
					}
				} else if (line.startsWith("div(")) {
					f = parseInt(line.substring(4, line.indexOf(")")))/10.0;
				} else if (line.startsWith("idiv(")) {
					f = parseInt(line.substring(5, line.indexOf(")")))/100.0;
				} else if (line.startsWith("iwid(")) {
					f1 = parseInt(line.substring(5, line.indexOf(")")))/100.0;
				} else if (line.startsWith("ScaleX(")) {
					scaleX = parseInt(line.substring(7, line.indexOf(")")))/100.0;
				} else if (line.startsWith("ScaleY(")) {
					scaleY = parseInt(line.substring(7, line.indexOf(")")))/100.0;
				} else if (line.startsWith("ScaleZ(")) {
					scaleZ = parseInt(line.substring(7, line.indexOf(")")))/100.0;
				} else if (line.startsWith("gwgr(")) {
					currentGwgr = parseInt(line.substring(5, line.indexOf(")")));
				} else if (line.startsWith("rims(")) {
					var p = line.substring(5, line.indexOf(")")).split(",");
					currentRims = {
						r: parseInt(p[0]||150), g: parseInt(p[1]||150), b: parseInt(p[2]||150),
						size: parseInt(p[3]), depth: parseInt(p[4])
					};
				} else if (line.startsWith("w(")) {
					var p = line.substring(2, line.indexOf(")")).split(",");
					if (!isStagePiece) {
						rad.legacyWheels.push({
							x: -parseFloat(p[0]) * f * f1 * scaleX * 0.1, 
							y: parseFloat(p[1]) * f * scaleY * 0.1,
							z: parseFloat(p[2]) * f * scaleZ * 0.1,
							rotates: parseInt(p[3]||0),
							width: parseFloat(p[4]) * f * f1 * 0.1  *0.1,
							height: parseFloat(p[5]) * f * 0.1,
							// Snapshot the current rims & gwgr state for THIS specific wheel!
							rims: Object.assign({}, currentRims),
							gwgr: currentGwgr
						});
					}
				}
			}
			
			// --- NEW: AUTO-CENTERING ---
			if ((!isStagePiece) && (fixCentreOfGravityForCars)) {
				var minX = webgl_verts[0], maxX = webgl_verts[0];
				var minY = webgl_verts[1], maxY = webgl_verts[1];
				var minZ = webgl_verts[2], maxZ = webgl_verts[2];
				for (var j = 0; j < webgl_verts.length; j += 3) {
					if (webgl_verts[j] < minX) minX = webgl_verts[j];
					if (webgl_verts[j] > maxX) maxX = webgl_verts[j];
					if (webgl_verts[j+1] < minY) minY = webgl_verts[j+1];
					if (webgl_verts[j+1] > maxY) maxY = webgl_verts[j+1];
					if (webgl_verts[j+2] < minZ) minZ = webgl_verts[j+2];
					if (webgl_verts[j+2] > maxZ) maxZ = webgl_verts[j+2];
				}
				rad.cx = (minX + maxX) / 2;
				rad.cy = 0;
				rad.cz = (minZ + maxZ) / 2;
				
				for (var j = 0; j < webgl_verts.length; j += 3) {
					webgl_verts[j] -= rad.cx;
					webgl_verts[j+1] -= rad.cy;
					webgl_verts[j+2] -= rad.cz;
				}
				
				if (rad.legacyWheels && rad.legacyWheels.length > 0) {
					for (var w = 0; w < rad.legacyWheels.length; w++) {
						rad.legacyWheels[w].x -= rad.cx;
						rad.legacyWheels[w].y -= rad.cy;
						rad.legacyWheels[w].z -= rad.cz;
					}
				}
			}
			// ---------------------------

			if (!isStagePiece) {
				rad.restWebglVerts = new Float32Array(webgl_verts);
				rad.deformVerts = new Float32Array(webgl_verts);
				rad.vertColors = new Float32Array(webgl_colors);
			}
			rad.vbuf = gl.createBuffer();
			gl.bindBuffer(gl.ARRAY_BUFFER, rad.vbuf);
			gl.bufferData(gl.ARRAY_BUFFER, isStagePiece ? new Float32Array(webgl_verts) : rad.deformVerts, isStagePiece ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW);

			rad.nbuf = gl.createBuffer();
			gl.bindBuffer(gl.ARRAY_BUFFER, rad.nbuf);
			gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(webgl_norms), gl.STATIC_DRAW);

			rad.cbuf = gl.createBuffer();
			gl.bindBuffer(gl.ARRAY_BUFFER, rad.cbuf);
			gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(webgl_colors), gl.STATIC_DRAW);

			rad.ibuf = gl.createBuffer();
			gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, rad.ibuf);
			gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(webgl_indices), gl.STATIC_DRAW);

			rad.edgebuf = gl.createBuffer();
			gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, rad.edgebuf);
			gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(webgl_edgeIndices), gl.STATIC_DRAW);

			var darkenFactor = 0.0
			if (isStagePiece) {
				//darkenFactor = hasStonecold ? 1.0 : 0.95;
				if ((hasStonecold) && (hasRoadProperty)) {
					darkenFactor = 0.80;
				} else {
					//darkenFactor = 1.0;
					darkenFactor = 0.80; //this is until all models are updated with road()
				}
			}
			// Feed the perfectly synced dark color array directly to the GPU
			rad.edgeColorBuf = gl.createBuffer();
			gl.bindBuffer(gl.ARRAY_BUFFER, rad.edgeColorBuf);
			gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(webgl_dark_colors), gl.STATIC_DRAW);

			rad.ni = webgl_indices.length;
			rad.nt = 1;
			rad.mat = mat4.create();
			rad.edgeCount = webgl_edgeIndices.length;
			rad.hasEdges = true;
			rad.isLegacyRad = true; 
			rad.ownlight = true;
			rad.hasStonecold = hasStonecold;
			rad.hasRoadProperty = hasRoadProperty;
			//rad.usesSpecialLighting = ((hasStonecold) && (hasRoadProperty));

			// --- Crucial Fix For Physics Engine Requirements ---
			if (isStagePiece) {
				rad.interact = true;
				rad.intershad = true;
				rad.dam = 1;
				rad.wallNormalThreshold = 0.67;
				rad.usesSpecialLighting = true;
			} else {
				rad.iscar = 1;
				rad.usesSpecialLighting = false;
			}
			// ---------------------------------------------------

			// Compute physics array
			rad.vrt = new Array(webgl_verts.length);
			rad.nrm = new Array(webgl_norms.length);
			
			// Checkpoints aggressively strip collisions from decals (nScale >= 2.0) to prevent invisible walls
			// Standard tracks only strip collisions from dynamic text (nScale >= 13.0) to preserve stonecold walls
			var collisionThreshold = isCheckpoint ? 1.5 : 12.0;

			rad.sx = 0;
			rad.sz = 0;

			for (var i = 0; i < webgl_verts.length; i += 3) {
				var vx = webgl_verts[i];
				var vy = webgl_verts[i + 1];
				var vz = webgl_verts[i + 2];

				rad.vrt[i] = -vx;
				rad.vrt[i + 1] = vy;
				rad.vrt[i + 2] = vz;
				
				var nx = webgl_norms[i];
				var ny = webgl_norms[i + 1];
				var nz = webgl_norms[i + 2];
				var nlen = Math.sqrt(nx * nx + ny * ny + nz * nz);
				
				// Zero out physics normals for decals/text based on the safety threshold
				if (nlen > collisionThreshold) {
					rad.nrm[i] = 0;
					rad.nrm[i + 1] = 0;
					rad.nrm[i + 2] = 0;
				} else {
					rad.nrm[i] = -nx;
					rad.nrm[i + 1] = ny;
					rad.nrm[i + 2] = nz;
				}

				// Skid boundaries require true minimums/maximums instead of absolute values
				if (rad.skid !== -1) {
					if (rad.sx === 0 || vx < rad.sx) rad.sx = vx;
					if (rad.bx === 0 || vx > rad.bx) rad.bx = vx;
					if (rad.sz === 0 || vz < rad.sz) rad.sz = vz;
					if (rad.bz === 0 || vz > rad.bz) rad.bz = vz;
				}
			}

			rad.tri = [];
			for (var i = 0; i < webgl_indices.length; i++) {
				rad.tri[i * 3] = webgl_indices[i];
				rad.tri[i * 3 + 1] = webgl_indices[i];
				rad.tri[i * 3 + 2] = webgl_indices[i];
			}

			buildCollisionWireframe(rad);
			rad.isCheckpoint = isCheckpoint ? true : false;
			// --- GENERATE PROCEDURAL WHEELS ---
			if (rad.legacyWheels.length > 0) {
				rad.visualWheels = [];
				for (var w = 0; w < rad.legacyWheels.length; w++) {
					var def = rad.legacyWheels[w];
					rad.visualWheels.push({
						def: def,
						mesh: createProceduralWheel(def, def.rims, 40)
					});
				}
			}
			rad.loaded = 1;
			console.log(`Loaded .xrad: ${file} | ${webgl_vert_count} verts`);
		}
	};
	rawFile.send(null);
}


function loadOldRad(file, rad, isStagePiece, isCheckpoint) {
	rad.loaded = 0;
	var rawFile = new XMLHttpRequest();
	rawFile.open("GET", file, true);
	
	rawFile.onreadystatechange = function () {
		if (rawFile.readyState === 4 && (rawFile.status === 200 || rawFile.status === 0)) {
			var text = rawFile.responseText;
			var lines = text.split('\n');
			
			var verts = [];
			var norms = [];
			var texs = [];
			var colors = [];
			var indices = [];
			var edgeIndices = [];
			var vertIndex = 0;
			var currentPoly = [];
			var currentColor = [0.52, 0.73, 1.0, 1.0];
			var hasGlass = false;
			var fsVal = 1; // Default fs value (usually 1 or 0)
			// --- NEW VARIABLES FOR LEGACY WHEELS ---
			rad.legacyWheels = [];
			var currentRims = { r: 150, g: 150, b: 150, size: 30, depth: 10 };
			var currentGwgr = 40;
			var isDecal = false;
			var isLight = false;
			var hasStonecold = false;
			var isHeadlight = false;
			var isBrakeLight = false;
			var isGr13 = false;
			var isGr18 = false;
			var isNoOutline = false;
			
			// --- Legacy Scaling Variables (Defaults) ---
			var f = 1.0;
			var f1 = 1.0;
			var scaleX = 1.0;
			var scaleY = 1.0;
			var scaleZ = 1.0;
			

			rad.skid = -1; // Default to -1 unless overridden by road()
			rad.wallDepthTolerance = 20; // Default collision depth
			
			// Helper to compute a flat polygon normal (Classic NFM 2004 3-Point Method)
			function calculatePolygonNormal(poly_3d) {
				if (poly_3d.length < 3) return [0, -1, 0];

				// Classic NFM only ever evaluates the first 3 vertices (Index 0, 1, and 2)
				// It completely ignores the spatial data of any remaining points in bent quads!
				var p0 = poly_3d[0];
				var p1 = poly_3d[1];
				var p2 = poly_3d[2];

				// Exact Cross-Product formula translated from Java NFM's Plane.java
				var nx = (p0[1] - p1[1]) * (p2[2] - p1[2]) - (p0[2] - p1[2]) * (p2[1] - p1[1]);
				var ny = (p0[2] - p1[2]) * (p2[0] - p1[0]) - (p0[0] - p1[0]) * (p2[2] - p1[2]);
				var nz = (p0[0] - p1[0]) * (p2[1] - p1[1]) - (p0[1] - p1[1]) * (p2[0] - p1[0]);

				var len = Math.sqrt(nx * nx + ny * ny + nz * nz);
				if (len > 1e-6) {
					// We don't need to negate this! The raw cross-product mathematically 
					// produces the exact same sign orientation as the old negated Newell's output.
					return [nx / len, ny / len, nz / len];
				}

				return [0, -1, 0];
			}

			// Helper to find 2D line segment intersection (with epsilon vertex tolerance)
			function getIntersection2D(p1, p2, p3, p4) {
				let x1 = p1[0], y1 = p1[1];
				let x2 = p2[0], y2 = p2[1];
				let x3 = p3[0], y3 = p3[1];
				let x4 = p4[0], y4 = p4[1];
				
				let denom = (y4 - y3) * (x2 - x1) - (x4 - x3) * (y2 - y1);
				if (Math.abs(denom) < 1e-9) return null; // Parallel or collinear (Safe for polyhacks!)
				
				let ua = ((x4 - x3) * (y1 - y3) - (y4 - y3) * (x1 - x3)) / denom;
				let ub = ((x2 - x1) * (y1 - y3) - (y2 - y1) * (x1 - x3)) / denom;
				
				let eps = 1e-3; // Prevent splitting directly at shared segment endpoints
				if (ua > eps && ua < 1 - eps && ub > eps && ub < 1 - eps) {
					return {
						x: x1 + ua * (x2 - x1),
						y: y1 + ua * (y2 - y1),
						ua: ua,
						ub: ub
					};
				}
				return null;
			}

			// Find best projection plane by maximizing projected 2D Newell Area
			function getBestProjectionPlane(indices, verts) {
				let area_yz = 0, area_xz = 0, area_xy = 0;
				let n = indices.length;
				for (let i = 0; i < n; i++) {
					let p1_idx = indices[i];
					let p2_idx = indices[(i + 1) % n];
					let p1 = [verts[p1_idx * 3], verts[p1_idx * 3 + 1], verts[p1_idx * 3 + 2]];
					let p2 = [verts[p2_idx * 3], verts[p2_idx * 3 + 1], verts[p2_idx * 3 + 2]];
					area_yz += (p1[1] - p2[1]) * (p1[2] + p2[2]);
					area_xz += (p1[0] - p2[0]) * (p1[2] + p2[2]);
					area_xy += (p1[0] - p2[0]) * (p1[1] + p2[1]);
				}
				area_yz = Math.abs(area_yz);
				area_xz = Math.abs(area_xz);
				area_xy = Math.abs(area_xy);
				
				if (area_yz >= area_xz && area_yz >= area_xy) return 'yz';
				if (area_xz >= area_yz && area_xz >= area_xy) return 'xz';
				return 'xy';
			}

			// Divide-and-conquer loops split ONLY at 2D intersection crossings (ignore collinear bridges)
			function splitLoop(indices, depth = 0) {
				if (depth > 10) return [indices]; // Prevent runaway recursion
				let n = indices.length;
				if (n < 3) return [];
				
				// Determine the original main projection plane for finding intersections
				let loopPlane = getBestProjectionPlane(indices, verts);
				
				let loop2D = indices.map(idx => {
					let x = verts[idx * 3];
					let y = verts[idx * 3 + 1];
					let z = verts[idx * 3 + 2];
					if (loopPlane === 'yz') return [y, z];
					if (loopPlane === 'xz') return [x, z];
					return [x, y];
				});
				
				for (let i = 0; i < n; i++) {
					for (let j = i + 2; j < n; j++) {
						if (i === 0 && j === n - 1) continue; // Skip adjacent segments
						
						let inter = getIntersection2D(
							loop2D[i], loop2D[(i + 1) % n],
							loop2D[j], loop2D[(j + 1) % n]
						);
						
						if (inter) {
							let idx_i = indices[i];
							let idx_ip1 = indices[(i + 1) % n];
							let idx_j = indices[j];
							let idx_jp1 = indices[(j + 1) % n];
							
							// Linearly interpolate 3D coordinates for Segment 1 (i -> i+1)
							let x_inter1 = verts[idx_i * 3] + inter.ua * (verts[idx_ip1 * 3] - verts[idx_i * 3]);
							let y_inter1 = verts[idx_i * 3 + 1] + inter.ua * (verts[idx_ip1 * 3 + 1] - verts[idx_i * 3 + 1]);
							let z_inter1 = verts[idx_i * 3 + 2] + inter.ua * (verts[idx_ip1 * 3 + 2] - verts[idx_i * 3 + 2]);
							
							// Linearly interpolate 3D coordinates for Segment 2 (j -> j+1)
							let x_inter2 = verts[idx_j * 3] + inter.ub * (verts[idx_jp1 * 3] - verts[idx_j * 3]);
							let y_inter2 = verts[idx_j * 3 + 1] + inter.ub * (verts[idx_jp1 * 3 + 1] - verts[idx_j * 3 + 1]);
							let z_inter2 = verts[idx_j * 3 + 2] + inter.ub * (verts[idx_jp1 * 3 + 2] - verts[idx_j * 3 + 2]);
							
							// Inject split vertices into global vertex arrays
							let new_idx1 = verts.length / 3;
							verts.push(x_inter1, y_inter1, z_inter1);
							norms.push(0, 1, 0);
							texs.push(0.5, 0.5);
							colors.push(...currentColor);
							vertIndex++;
							
							let new_idx2 = verts.length / 3;
							verts.push(x_inter2, y_inter2, z_inter2);
							norms.push(0, 1, 0);
							texs.push(0.5, 0.5);
							colors.push(...currentColor);
							vertIndex++;
							
							// Divide indices list into Loop 1 and Loop 2
							let loop1 = [];
							for (let k = (i + 1) % n; k !== (j + 1) % n; k = (k + 1) % n) {
								loop1.push(indices[k]);
							}
							loop1.push(new_idx2);
							
							let loop2 = [];
							for (let k = (j + 1) % n; k !== (i + 1) % n; k = (k + 1) % n) {
								loop2.push(indices[k]);
							}
							loop2.push(new_idx1);
							
							// Recursively resolve any remaining intersections
							return splitLoop(loop1, depth + 1).concat(splitLoop(loop2, depth + 1));
						}
					}
				}
				return [indices];
			}

			// Split polygon into multiple simple loops at pinched/repeated vertices
			function splitAtRepeatedVertices(indicesList, verts3D, tol) {
				if (!tol) tol = 1e-4;
				var loops = [];
				
				function distanceSq(vi1, vi2) {
					var x1 = verts3D[vi1 * 3], y1 = verts3D[vi1 * 3 + 1], z1 = verts3D[vi1 * 3 + 2];
					var x2 = verts3D[vi2 * 3], y2 = verts3D[vi2 * 3 + 1], z2 = verts3D[vi2 * 3 + 2];
					return (x1 - x2) * (x1 - x2) + (y1 - y2) * (y1 - y2) + (z1 - z2) * (z1 - z2);
				}
				
				function processLoop(loop) {
					for (var i = 0; i < loop.length; i++) {
						for (var j = i + 2; j < loop.length; j++) {
							// removed safety continue
							if (distanceSq(loop[i], loop[j]) < tol) {
								var loop1 = loop.slice(i, j);
								var loop2 = loop.slice(0, i).concat(loop.slice(j));
								processLoop(loop1);
								processLoop(loop2);
								return;
							}
						}
					}
					if (loop.length >= 3) {
						loops.push(loop);
					}
				}
				
				processLoop(indicesList);
				return loops;
			}
			
			// Helper to triangulate clean simple polygons symmetrically and robustly
			function triangulatePolygon(poly_3d) {
				var n = poly_3d.length;
				if (n < 3) return [];
				if (n === 3) return [[0, 1, 2]];
				
				// Calculate Newell normal (areas)
				var mx = 0, my = 0, mz = 0;
				for (var i = 0; i < n; i++) {
					var p1 = poly_3d[i];
					var p2 = poly_3d[(i + 1) % n];
					mx += (p1[1] - p2[1]) * (p1[2] + p2[2]);
					my += (p1[2] - p2[2]) * (p1[0] + p2[0]);
					mz += (p1[0] - p2[0]) * (p1[1] + p2[1]);
				}
				
				var area_yz_newell = Math.abs(mx) * 0.5;
				var area_xz_newell = Math.abs(my) * 0.5;
				var area_xy_newell = Math.abs(mz) * 0.5;
				
				// Calculate 3D bounding box dimensions
				var minX = poly_3d[0][0], maxX = poly_3d[0][0];
				var minY = poly_3d[0][1], maxY = poly_3d[0][1];
				var minZ = poly_3d[0][2], maxZ = poly_3d[0][2];
				for (var i = 1; i < n; i++) {
					if (poly_3d[i][0] < minX) minX = poly_3d[i][0];
					if (poly_3d[i][0] > maxX) maxX = poly_3d[i][0];
					if (poly_3d[i][1] < minY) minY = poly_3d[i][1];
					if (poly_3d[i][1] > maxY) maxY = poly_3d[i][1];
					if (poly_3d[i][2] < minZ) minZ = poly_3d[i][2];
					if (poly_3d[i][2] > maxZ) maxZ = poly_3d[i][2];
				}
				
				var rx = maxX - minX;
				var ry = maxY - minY;
				var rz = maxZ - minZ;
				
				var bbox_yz = ry * rz;
				var bbox_xz = rx * rz;
				var bbox_xy = rx * ry;
				
				// Unified Scoring: Newell area weighted by spatial BBox spread
				var score_yz = area_yz_newell * bbox_yz;
				var score_xz = area_xz_newell * bbox_xz;
				var score_xy = area_xy_newell * bbox_xy;
				
				var poly_2d = [];
				if (score_yz >= score_xz && score_yz >= score_xy) {
					for (var i = 0; i < n; i++) {
						poly_2d.push([poly_3d[i][1], poly_3d[i][2]]);
					}
				} else if (score_xz >= score_yz && score_xz >= score_xy) {
					for (var i = 0; i < n; i++) {
						poly_2d.push([poly_3d[i][0], poly_3d[i][2]]);
					}
				} else {
					for (var i = 0; i < n; i++) {
						poly_2d.push([poly_3d[i][0], poly_3d[i][1]]);
					}
				}
				
				function area2D(p1, p2, p3) {
					return (p2[0] - p1[0]) * (p3[1] - p1[1]) - (p3[0] - p1[0]) * (p2[1] - p1[1]);
				}
				
				var s = 0;
				for (var i = 0; i < n; i++) {
					var p1 = poly_2d[i];
					var p2 = poly_2d[(i + 1) % n];
					s += (p2[0] - p1[0]) * (p2[1] + p1[1]);
				}
				var isCCW = s < 0;
				
				function isCoincident(p, a, b, c, tol) {
					if (!tol) tol = 1e-5;
					var d1 = (p[0] - a[0])*(p[0] - a[0]) + (p[1] - a[1])*(p[1] - a[1]);
					var d2 = (p[0] - b[0])*(p[0] - b[0]) + (p[1] - b[1])*(p[1] - b[1]);
					var d3 = (p[0] - c[0])*(p[0] - c[0]) + (p[1] - c[1])*(p[1] - c[1]);
					return d1 < tol || d2 < tol || d3 < tol;
				}
				
				function isPointInTriangle(p, a, b, c) {
					if (isCoincident(p, a, b, c)) return false;
					var areaABC = Math.abs(area2D(a, b, c));
					var areaPAB = Math.abs(area2D(p, a, b));
					var areaPBC = Math.abs(area2D(p, b, c));
					var areaPCA = Math.abs(area2D(p, c, a));
					// Strict internal check: allows bridges directly on the border to ignore falsely flagging
					if (areaPAB < 1e-5 || areaPBC < 1e-5 || areaPCA < 1e-5) return false;
					return Math.abs(areaABC - (areaPAB + areaPBC + areaPCA)) < 1e-4;
				}
				
				var indices = [];
				for (var i = 0; i < n; i++) indices.push(i);
				var triangles = [];
				
				var attempts = 0;
				var maxAttempts = n * n;
				while (indices.length >= 3 && attempts < maxAttempts) {
					attempts++;
					
					var bestEarIndex = -1;
					var maxAbsX = -1;
					
					// Evaluate all valid ears to select the one furthest from center plane (largest absolute X)
					for (var i = 0; i < indices.length; i++) {
						var prev_idx = indices[(i - 1 + indices.length) % indices.length];
						var curr_idx = indices[i];
						var next_idx = indices[(i + 1) % indices.length];
						
						var p_prev = poly_2d[prev_idx];
						var p_curr = poly_2d[curr_idx];
						var p_next = poly_2d[next_idx];
						
						var val = area2D(p_prev, p_curr, p_next);
						var isConvex = isCCW ? (val > 1e-5) : (val < -1e-5);
						
						if (isConvex) {
							var isEar = true;
							for (var k = 0; k < indices.length; k++) {
								var idx = indices[k];
								if (idx === prev_idx || idx === curr_idx || idx === next_idx) continue;
								if (isPointInTriangle(poly_2d[idx], p_prev, p_curr, p_next)) {
									isEar = false;
									break;
								}
							}
							
							if (isEar) {
								var absX = Math.abs(poly_3d[curr_idx][0]);
								if (absX > maxAbsX) {
									maxAbsX = absX;
									bestEarIndex = i;
								}
							}
						}
					}
					
					if (bestEarIndex === -1) {
						break;
					}
					
					var prev_idx = indices[(bestEarIndex - 1 + indices.length) % indices.length];
					var curr_idx = indices[bestEarIndex];
					var next_idx = indices[(bestEarIndex + 1) % indices.length];
					
					triangles.push([prev_idx, curr_idx, next_idx]);
					indices.splice(bestEarIndex, 1);
				}
				
				// Fallback
				if (indices.length >= 3) {
					for (var j = 1; j < indices.length - 1; j++) {
						triangles.push([indices[0], indices[j], indices[j + 1]]);
					}
				}
				
				return triangles;
			}

			function closeCurrentPoly() {
				if (currentPoly.length >= 3) {
					var originalPoly3D = [];
					for (var j = 0; j < currentPoly.length; j++) {
						originalPoly3D.push([
							verts[currentPoly[j] * 3],
							verts[currentPoly[j] * 3 + 1],
							verts[currentPoly[j] * 3 + 2]
						]);
					}
					var pNormal = calculatePolygonNormal(originalPoly3D);
					if (fsVal < 0) {
						pNormal[0] = -pNormal[0];
						pNormal[1] = -pNormal[1];
						pNormal[2] = -pNormal[2];
					}
					if (isStagePiece && pNormal[1] < 0.2) {
						pNormal[0] = -pNormal[0];
						pNormal[1] = -pNormal[1];
						pNormal[2] = -pNormal[2];
					}


					isLight = isHeadlight || isBrakeLight;
					
					if (!isLight && !isNoOutline) {
						for (var k = 0; k < currentPoly.length; k++) {
							edgeIndices.push(currentPoly[k]);
							edgeIndices.push(currentPoly[(k + 1) % currentPoly.length]);
						}
					}

					var subLoops = splitAtRepeatedVertices(currentPoly, verts, 1e-4);
					var finalLoops = [];
					for (var s = 0; s < subLoops.length; s++) {
						var crossed = splitLoop(subLoops[s]);
						for (var c = 0; c < crossed.length; c++) {
							if (crossed[c].length >= 3) {
								finalLoops.push(crossed[c]);
							}
						}
					}

					var normalScale = 1.0;
					if (isDecal) normalScale = 2.0;
					if (isHeadlight) normalScale = 3.0;
					if (isBrakeLight) normalScale = 4.0;
					if (isGr13) normalScale = 13.0;
					if (isGr18) normalScale = 18.0;

					for (var s = 0; s < finalLoops.length; s++) {
						var subLoop = finalLoops[s];
						var subLoopVerts3D = [];
						for (var k = 0; k < subLoop.length; k++) {
							var vi = subLoop[k];
							subLoopVerts3D.push([
								verts[vi * 3],
								verts[vi * 3 + 1],
								verts[vi * 3 + 2]
							]);
							norms[vi * 3] = pNormal[0] * normalScale;
							norms[vi * 3 + 1] = pNormal[1] * normalScale;
							norms[vi * 3 + 2] = pNormal[2] * normalScale;
						}

						var polyTriangles = triangulatePolygon(subLoopVerts3D);
						for (var t = 0; t < polyTriangles.length; t++) {
							var tri = polyTriangles[t];
							indices.push(
								subLoop[tri[0]],
								subLoop[tri[1]],
								subLoop[tri[2]]
							);
						}
					}
				}
				currentPoly = [];
				fsVal = 1;
				isDecal = false;
				isHeadlight = false;
				isBrakeLight = false;
				isLight = false;
				isGr13 = false;
				isGr18 = false;
				isNoOutline = false;
			}

			
			for (var i = 0; i < lines.length; i++) {
				var line = lines[i].trim();
				
				
				
				if (line === "<p>" || line === "[p]") {
					closeCurrentPoly();
					continue;
				}
				if (line.startsWith("strictshader()")) { // --- ADD THIS ---
					rad.strictShader = true;
				}
				
				if (line.startsWith("skid(")) {
					rad.skid = parseInt(line.substring(5, line.indexOf(")")));
				} else if (line.startsWith("skid")) {
					var val = line.substring(4).replace(/[()]/g, '');
					if (val) rad.skid = parseInt(val);
				}
				
				if (line.startsWith("c(")) {
					var parts = line.substring(2, line.length-1).split(',');
					currentColor = [
						parseInt(parts[0]||133)/255,
						parseInt(parts[1]||186)/255,
						parseInt(parts[2]||255)/255,
						1.0
					];
				}
				
				if (line.startsWith("glass")) {
					currentColor = [133/255, 186/255, 255/255, 0.4];
					hasGlass = true;
				}
				if (line.startsWith("fs(")) {
						fsVal = parseInt(line.substring(3, line.indexOf(")")));
				}
				if (line.startsWith("grounded(")) {
						//rad.wallDepthTolerance = parseInt(line.substring(9, line.indexOf(")"))); //collisions dont work well with this enabled
				}
				
				// Detect specific light types based on NFM tags
				if (line.includes("lightB") || line.includes("lightBrake")) {
					isBrakeLight = true;
					isLight = true;
				} else if (line.includes("lightF") || line.includes("light")) {
					isHeadlight = true;
					isLight = true;
				}
				// Detect negative gr values (e.g., gr(-14) or gr(-25))
				if (line.startsWith("gr(")) {
					var grVal = parseInt(line.substring(3, line.indexOf(")")));
					if (grVal < 0) {
						isDecal = true;
					}
					if (grVal === -13) {
						isGr13 = true;
					}
					if (grVal === -18) {
						isGr18 = true;
					}
				}
				
				// Detect the stonecold directive at the start of the file
				if (line.startsWith("stonecold")) {
					hasStonecold = true;
				}
				if (line.startsWith("newstone")) {
					hasStonecold = true;
				}
				if (line.startsWith("noOutline")) {
					isNoOutline = true;
				}
				
				// --- Parse Legacy Scale Command Directives ---
				if (line.startsWith("div")) {
					f = getIntValue("div", line, 0) / 10.0;
				}
				if (line.startsWith("idiv")) {
					f = getIntValue("idiv", line, 0) / 100.0;
				}
				if (line.startsWith("iwid")) {
					f1 = getIntValue("iwid", line, 0) / 100.0;
				}
				if (line.startsWith("ScaleX")) {
					scaleX = getIntValue("ScaleX", line, 0) / 100.0;
				}
				if (line.startsWith("ScaleY")) {
					scaleY = getIntValue("ScaleY", line, 0) / 100.0;
				}
				if (line.startsWith("ScaleZ")) {
					scaleZ = getIntValue("ScaleZ", line, 0) / 100.0;
				}
				
				// --- Parse and Scale Vertex Positions ---
				if (line.startsWith("p(")) {
					var coords = line.substring(2, line.length-1).split(',');
					if (coords.length >= 3) {
						let x = -parseFloat(coords[0]);
						let y = parseFloat(coords[1]);
						let z = parseFloat(coords[2]);
						
						// normally 0.1, higher for ease of debugging
						let vx = x * f * f1 * scaleX * 0.1;
						let vy = -y * f * scaleY * 0.1;
						let vz = z * f * scaleZ * 0.1;
						
						verts.push(vx, vy, vz);
						norms.push(0, 1, 0); // Temporary placeholder normal
						texs.push(0.5, 0.5);
						colors.push(...currentColor);
						
						currentPoly.push(vertIndex++);
					}
				}
				
				if (line === "</p>" || line === "[/p]" || (i === lines.length-1 && currentPoly.length > 2)) {
					closeCurrentPoly();
				}
				// --- Parse Legacy Wheel Command Directives ---
				if (line.startsWith("gwgr(")) {
					currentGwgr = parseInt(line.substring(5, line.indexOf(")")));
				}
				if (line.startsWith("rims(")) {
					var p = line.substring(5, line.indexOf(")")).split(",");
					currentRims = {
						r: parseInt(p[0]||150), g: parseInt(p[1]||150), b: parseInt(p[2]||150),
						size: parseInt(p[3]), depth: parseInt(p[4])
					};
				}
				if (line.startsWith("w(")) {
					var p = line.substring(2, line.indexOf(")")).split(",");
					if (!isStagePiece) {
						rad.legacyWheels.push({
							x: -parseFloat(p[0]) * f * f1 * scaleX * 0.1, 
							y: parseFloat(p[1]) * f * scaleY * 0.1,
							z: parseFloat(p[2]) * f * scaleZ * 0.1,
							rotates: parseInt(p[3]||0),
							width: parseFloat(p[4]) * f * f1 * 0.1  *0.1,
							height: parseFloat(p[5]) * f * 0.1,
							// Snapshot the current rims & gwgr state for THIS specific wheel!
							rims: Object.assign({}, currentRims),
							gwgr: currentGwgr
						});
					}
				}
			}
			
			// Main WebGL buffers...
			
			if (!isStagePiece) {
				rad.restWebglVerts = new Float32Array(verts);
				rad.deformVerts = new Float32Array(verts);
			}
			rad.vbuf = gl.createBuffer();
			gl.bindBuffer(gl.ARRAY_BUFFER, rad.vbuf);
			gl.bufferData(gl.ARRAY_BUFFER, isStagePiece ? new Float32Array(verts) : rad.deformVerts, isStagePiece ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW);
			
			rad.nbuf = gl.createBuffer();
			gl.bindBuffer(gl.ARRAY_BUFFER, rad.nbuf);
			gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(norms), gl.STATIC_DRAW);
			
			rad.tbuf = gl.createBuffer();
			gl.bindBuffer(gl.ARRAY_BUFFER, rad.tbuf);
			gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(texs), gl.STATIC_DRAW);
			
			rad.cbuf = gl.createBuffer();
			gl.bindBuffer(gl.ARRAY_BUFFER, rad.cbuf);
			gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(colors), gl.STATIC_DRAW);
			
			rad.ibuf = gl.createBuffer();
			gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, rad.ibuf);
			gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
			
			rad.edgebuf = gl.createBuffer();
			gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, rad.edgebuf);
			gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(edgeIndices), gl.STATIC_DRAW);
			rad.edgeCount = edgeIndices.length;
			
			// Store the flag on the rad object for the rendering method
			rad.hasStonecold = hasStonecold;

			// --- OPTIMIZATION: Emulate alpha blending by darkening polygon colors ---
			var darkenFactor = 0.0;
			if (hasStonecold) darkenFactor = 0.95;
			var darkColors = new Float32Array(colors.length);
			for (var i = 0; i < colors.length; i += 4) {
				darkColors[i]   = colors[i] * darkenFactor;
				darkColors[i+1] = colors[i+1] * darkenFactor;
				darkColors[i+2] = colors[i+2] * darkenFactor;
				darkColors[i+3] = 1.0; // Fully opaque to prevent canvas background bleed
			}
			rad.edgeColorBuf = gl.createBuffer();
			gl.bindBuffer(gl.ARRAY_BUFFER, rad.edgeColorBuf);
			gl.bufferData(gl.ARRAY_BUFFER, darkColors, gl.STATIC_DRAW);
			// ----------------------------------------------------------------------
			
			rad.ni = indices.length;
			rad.nt = 1;
			rad.mat = mat4.create();
			rad.isCheckpoint = isCheckpoint ? true : false;
			rad.loaded = 1;
			rad.alpha = hasGlass ? 1 : 0;
			rad.ownlight = true;
			rad.hasEdges = true;
			rad.isLegacyRad = true;
			
			// Set stage piece properties if applicable
			if (isStagePiece) {
				rad.interact = true;
				rad.intershad = true;
				rad.dam = 1;
				//rad.wallDepthTolerance = 20;
				rad.wallNormalThreshold = 0.67;
			} else {
				rad.iscar = 1;
			}
			
			

			rad.colrad = 0;
			rad.bx = 0;
			rad.by = 0;
			rad.bz = 0;
			rad.sx = 0;
			rad.sz = 0;
			for (var i = 0; i < verts.length / 3; i++) {
				var vx = verts[i * 3];
				var vy = verts[i * 3 + 1];
				var vz = verts[i * 3 + 2];
				var tcrad = Math.sqrt(vx * vx + vy * vy + vz * vz);
				if (tcrad > rad.colrad) {
					rad.colrad = tcrad;
				}
				var bx_limit = Math.abs(vx);
				var by_limit = Math.abs(vy);
				var bz_limit = Math.abs(vz);
				
				if (isStagePiece) {
					by_limit += rad.wallDepthTolerance; // Vertical buffer padding spanning the full collision depth
				}
				
				if (bx_limit > rad.bx) rad.bx = bx_limit;
				if (by_limit > rad.by) rad.by = by_limit;
				if (bz_limit > rad.bz) rad.bz = bz_limit;

				// Skid boundaries require true minimums/maximums instead of absolute values
				if (rad.skid !== -1) {
					if (rad.sx === 0 || vx < rad.sx) rad.sx = vx;
					if (rad.bx === 0 || vx > rad.bx) rad.bx = vx;
					if (rad.sz === 0 || vz < rad.sz) rad.sz = vz;
					if (rad.bz === 0 || vz > rad.bz) rad.bz = vz;
				}
			}
			

			var coll_verts = new Array(verts.length);
			for (var i = 0; i < verts.length; i += 3) {
				coll_verts[i] = -verts[i];	   // Unflip X-axis specifically for the collision arrays
				coll_verts[i + 1] = verts[i + 1];
				coll_verts[i + 2] = verts[i + 2];
			}
			rad.vrt = coll_verts;

			var collisionThreshold = isCheckpoint ? 1.5 : 12.0;
			var coll_norms = new Array(norms.length);
			for (var i = 0; i < norms.length; i += 3) {
				var nx = norms[i];
				var ny = norms[i + 1];
				var nz = norms[i + 2];
				var nlen = Math.sqrt(nx * nx + ny * ny + nz * nz);
				
				if (nlen > collisionThreshold) {
					coll_norms[i] = 0;
					coll_norms[i + 1] = 0;
					coll_norms[i + 2] = 0;
				} else {
					coll_norms[i] = -nx;	   // Unflip X-axis specifically for the collision arrays
					coll_norms[i + 1] = ny;
					coll_norms[i + 2] = nz;
				}
			}
			rad.nrm = coll_norms; // Save raw normal array for shadow/collision calculations

			rad.tri = [];
			for (var i = 0; i < indices.length; i++) {
				rad.tri[i * 3] = indices[i];	 // Vertex index
				rad.tri[i * 3 + 1] = indices[i]; // Normal index (maps directly to vertex index)
				rad.tri[i * 3 + 2] = indices[i]; // Texture index (maps directly to vertex index)
			}
			
			buildCollisionWireframe(rad);
			// --- GENERATE PROCEDURAL WHEELS ---
			if (rad.legacyWheels.length > 0) {
				rad.visualWheels = [];
				for (var w = 0; w < rad.legacyWheels.length; w++) {
					var def = rad.legacyWheels[w];
					rad.visualWheels.push({
						def: def,
						mesh: createProceduralWheel(def, def.rims, 40)
					});
				}
			}
			console.log(`Loaded .rad: ${file} | ${vertIndex} verts`);
		}
	};
	rawFile.send(null);
}







function loadrad3D(file, rad) {
	rad.loaded = 0;
	var rawFile = new XMLHttpRequest();
	rawFile.open("GET", file, true);
	rawFile.onreadystatechange = function () {
		if (rawFile.readyState === 4) {
			if (rawFile.status === 200 || rawFile.status == 0) {
				var allText = rawFile.responseText;
				var readlines = allText.split('\n');
				rad.colrad = 0;
				rad.iscar = 0;
				rad.intershad = false;
				rad.interact = false;
				rad.copyonly = false;
				rad.skid = -1;
				var vrt = [];
				var nrm = [];
				var tex = [];
				var tri = [];
				var texufile = [];
				texufile[0] = "none";
				var bcr = 128,
				bcg = 128,
				bcb = 128,
				bca = 255;
				var scale = 1;
				var scaleX = 1;
				var flipx = -1;
				for (var i = 0; i < readlines.length; i++) {
					var line = readlines[i].trim();
					if (strtsWith(line, "flipX()")) {
						flipx = 1;
					}
					if (strtsWith(line, "scale")) {
						scale = getFloatValue("scale", line, 0);
					}
					if (strtsWith(line, "Xscale")) {
						scaleX = getFloatValue("Xscale", line, 0);
					}
					if (strtsWith(line, "enableAlpha()")) {
						rad.alpha = 1;
					}
					if (strtsWith(line, "ownLight()")) {
						rad.ownlight = true;
					}
					if (strtsWith(line, "ownShade()")) {
						rad.ownshade = true;
					}
					if (strtsWith(line, "car()")) {
						rad.iscar = 1;
						rad.alpha = 1;
					}
					if (strtsWith(line, "skid")) {
						rad.skid = getIntValue("skid", line, 0);
						rad.sx = 0;
						rad.bx = 0;
						rad.sz = 0;
						rad.bz = 0;
					}
					if (strtsWith(line, "intershad()")) {
						rad.intershad = true;
						if (rad.dam == null) {
							rad.dam = 1;
						}
						rad.wallDepthTolerance = 20;
						rad.wallNormalThreshold = 0.67;
					}
					if (strtsWith(line, "interact()")) {
						rad.interact = true;
						if (rad.dam == null) {
							rad.dam = 1;
						}
						rad.wallDepthTolerance = 20;
						rad.wallNormalThreshold = 0.67;
					}
					if (strtsWith(line, "dam()")) {
						rad.dam = 3;
					}
					if (strtsWith(line, "bndmax")) {
						//rad.wallDepthTolerance = getFloatValue("bndmax", line, 0);
					}
					if (strtsWith(line, "walarc")) {
						rad.wallNormalThreshold = getFloatValue("walarc", line, 0);
					}
					if (strtsWith(line, "copyonly()")) {
						rad.copyonly = true;
					}
					if (strtsWith(line, "texture")) {
						if (HDTextures) {
							texufile[rad.nt] = "data/3D/textures/" + getStringValue("texture", line, 0).replace('.png', '_waifu2x_noise-1_scale_x4.0.png');
						} else {
							texufile[rad.nt] = "data/3D/textures/" + getStringValue("texture", line, 0);
						}
						rad.nt++;
					}
					if (strtsWith(line, "intertexture")) {
						texufile[rad.nt] = "data/interface" + rdres + "/" + getStringValue("intertexture", line, 0);
						rad.nt++;
					}
					if (strtsWith(line, "grouptexture")) {
						rad.tgn = (getIntValue("grouptexture", line, 0) + 1);
					}
					if (line.indexOf("v(") != -1) {
						line = line.substring(2, line.indexOf(")v"));
						var arr = line.split(',');
						for (var k = 0; k < arr.length; k++) {
							vrt[k] = parseFloat(arr[k]);
						}
						if (rad.copyonly || rad.intershad || rad.interact || rad.iscar) {
							rad.vrt = vrt;
						}
					}
					if (line.indexOf("n(") != -1) {
						line = line.substring(2, line.indexOf(")n"));
						var arr = line.split(',');
						for (var k = 0; k < arr.length; k++) {
							nrm[k] = parseFloat(arr[k]);
						}
						if (rad.copyonly || rad.intershad || rad.interact) {
							rad.nrm = nrm;
						}
					}
					if (line.indexOf("t(") != -1) {
						line = line.substring(2, line.indexOf(")t"));
						var arr = line.split(',');
						for (var k = 0; k < arr.length; k++) {
							tex[k] = parseFloat(arr[k]);
						}
						if (rad.copyonly || rad.iscar) {
							rad.tex = tex;
						}
					}
					if (line.indexOf("p(") != -1) {
						line = line.substring(2, line.indexOf(")p"));
						var arr = line.split(',');
						for (var k = 0; k < arr.length; k++) {
							tri[k] = parseInt(arr[k]);
						}
						if (rad.copyonly || rad.intershad || rad.interact || rad.iscar) {
							rad.tri = tri;
						}
					}
				}
				if (!rad.copyonly) {
					if (rad.nt == 0) {
						rad.nt = 1;
					}
					rad.ni = (tri.length / 3);
					if (scale != 1) {
						for (var i = 0; i < vrt.length; i++) {
							vrt[i] *= scale;
						}
					}
					if (scaleX != 1) {
						for (var i = 0; i < vrt.length; i += 3) {
							vrt[i] *= scaleX;
						}
						rad.vrt = vrt;
					}
					var indice = [];
					var vert = [];
					var norm = [];
					var texu = [];
					rad.bx = 0;
					rad.by = 0;
					rad.bz = 0;
					for (var i = 0; i < rad.ni; i++) {
						indice[i] = i;
						vert[(i * 3)] = (vrt[(tri[(i * 3)] * 3)] * flipx);
						vert[((i * 3) + 1)] = vrt[((tri[(i * 3)] * 3) + 1)];
						vert[((i * 3) + 2)] = vrt[((tri[(i * 3)] * 3) + 2)];
						var tcrad = Math.sqrt((vert[(i * 3)] * vert[(i * 3)]) + (vert[((i * 3) + 1)] * vert[((i * 3) + 1)]) + (vert[((i * 3) + 2)] * vert[((i * 3) + 2)]));
						if (tcrad > rad.colrad) {
							rad.colrad = tcrad;
						}
						if (Math.abs(vert[(i * 3)]) > rad.bx) {
							rad.bx = Math.abs(vert[(i * 3)]);
						}
						if (Math.abs(vert[((i * 3) + 1)]) > rad.by) {
							rad.by = Math.abs(vert[((i * 3) + 1)]);
						}
						if (Math.abs(vert[((i * 3) + 2)]) > rad.bz) {
							rad.bz = Math.abs(vert[((i * 3) + 2)]);
						}
						if (rad.skid != -1) {
							if (rad.sx == 0 || vert[(i * 3)] < rad.sx) {
								rad.sx = vert[(i * 3)];
							}
							if (rad.bx == 0 || vert[(i * 3)] > rad.bx) {
								rad.bx = vert[(i * 3)];
							}
							if (rad.sz == 0 || vert[((i * 3) + 2)] < rad.sz) {
								rad.sz = vert[((i * 3) + 2)];
							}
							if (rad.bz == 0 || vert[((i * 3) + 2)] > rad.bz) {
								rad.bz = vert[((i * 3) + 2)];
							}
						}
						if ((!rad.ownlight) && (!rad.ownshade)) {
							norm[(i * 3)] = nrm[(tri[((i * 3) + 1)] * 3)];
							norm[((i * 3) + 1)] = nrm[((tri[((i * 3) + 1)] * 3) + 1)];
							norm[((i * 3) + 2)] = nrm[((tri[((i * 3) + 1)] * 3) + 2)];
						}
						texu[(i * 2)] = tex[(tri[((i * 3) + 2)] * 2)];
						texu[((i * 2) + 1)] = (1 - tex[((tri[((i * 3) + 2)] * 2) + 1)]);
					}
					if (rad.iscar) {
				rad.restWebglVerts = new Float32Array(vert);
				rad.deformVerts = new Float32Array(vert);
				rad.dvert = rad.deformVerts; // keeps firexp() / chipburn() working
			}
			rad.vbuf = gl.createBuffer();
			gl.bindBuffer(gl.ARRAY_BUFFER, rad.vbuf);
			gl.bufferData(gl.ARRAY_BUFFER, rad.iscar ? rad.deformVerts : new Float32Array(vert), rad.iscar ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
					if ((!rad.ownlight) && (!rad.ownshade)) {
						rad.nbuf = gl.createBuffer();
						gl.bindBuffer(gl.ARRAY_BUFFER, rad.nbuf);
						gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(norm), gl.STATIC_DRAW);
					}
					rad.tbuf = gl.createBuffer();
					gl.bindBuffer(gl.ARRAY_BUFFER, rad.tbuf);
					gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(texu), gl.STATIC_DRAW);
					rad.ibuf = gl.createBuffer();
					gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, rad.ibuf);
					gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indice), gl.STATIC_DRAW);
					rad.loaded = 1;
					rad.mat = mat4.create();
					buildCollisionWireframe(rad);
					if (!rad.tgn) {
						if (texufile[0] != "none") {
							if (rad.nt == 1) {
								var image = new Image();
								image.onload = function () {
									rad.texture = gl.createTexture();
									gl.bindTexture(gl.TEXTURE_2D, rad.texture);
									gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
									if (isPowerOf2(image.width) && isPowerOf2(image.height)) {
										gl.generateMipmap(gl.TEXTURE_2D);
									} else {
										gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
										gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
										gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
									}
									rad.loaded++;
								};
								image.src = texufile[0];
							} else {
								rad.texture = [];
								var image0 = new Image();
								image0.onload = function () {
									rad.texture[0] = gl.createTexture();
									gl.bindTexture(gl.TEXTURE_2D, rad.texture[0]);
									gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image0);
									if (isPowerOf2(image0.width) && isPowerOf2(image0.height)) {
										gl.generateMipmap(gl.TEXTURE_2D);
									} else {
										gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
										gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
										gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
									}
									rad.loaded++;
								};
								image0.src = texufile[0];
								var image1 = new Image();
								image1.onload = function () {
									rad.texture[1] = gl.createTexture();
									gl.bindTexture(gl.TEXTURE_2D, rad.texture[1]);
									gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image1);
									if (isPowerOf2(image1.width) && isPowerOf2(image1.height)) {
										gl.generateMipmap(gl.TEXTURE_2D);
									} else {
										gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
										gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
										gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
									}
									rad.loaded++;
								};
								image1.src = texufile[1];
								if (rad.nt > 2) {
									var image2 = new Image();
									image2.onload = function () {
										rad.texture[2] = gl.createTexture();
										gl.bindTexture(gl.TEXTURE_2D, rad.texture[2]);
										gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image2);
										if (isPowerOf2(image2.width) && isPowerOf2(image2.height)) {
											gl.generateMipmap(gl.TEXTURE_2D);
										} else {
											gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
											gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
											gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
										}
										rad.loaded++;
									};
									image2.src = texufile[2];
								}
								if (rad.nt > 3) {
									var image3 = new Image();
									image3.onload = function () {
										rad.texture[3] = gl.createTexture();
										gl.bindTexture(gl.TEXTURE_2D, rad.texture[3]);
										gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image3);
										if (isPowerOf2(image3.width) && isPowerOf2(image3.height)) {
											gl.generateMipmap(gl.TEXTURE_2D);
										} else {
											gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
											gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
											gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
										}
										rad.loaded++;
									};
									image3.src = texufile[3];
								}
								if (rad.nt > 4) {
									var image4 = new Image();
									image4.onload = function () {
										rad.texture[4] = gl.createTexture();
										gl.bindTexture(gl.TEXTURE_2D, rad.texture[4]);
										gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image4);
										if (isPowerOf2(image4.width) && isPowerOf2(image4.height)) {
											gl.generateMipmap(gl.TEXTURE_2D);
										} else {
											gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
											gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
											gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
										}
										rad.loaded++;
									};
									image4.src = texufile[4];
								}
								if (rad.nt > 5) {
									var image5 = new Image();
									image5.onload = function () {
										rad.texture[5] = gl.createTexture();
										gl.bindTexture(gl.TEXTURE_2D, rad.texture[5]);
										gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image5);
										if (isPowerOf2(image5.width) && isPowerOf2(image5.height)) {
											gl.generateMipmap(gl.TEXTURE_2D);
										} else {
											gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
											gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
											gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
										}
										rad.loaded++;
									};
									image5.src = texufile[5];
								}
							}
						} else {
							rad.loaded++;
						}
					} else {
						rad.loaded++;
					}
				} else {
					rad.loaded = 1;
				}
			}
		}
	};
	rawFile.send(null);
}
function texturegroup() {
	return {
		loaded: 0,
		texture: null
	};
}
function loadtgroup(tgrp, n) {
	tgrp.texture = gl.createTexture();
	gl.bindTexture(gl.TEXTURE_2D, tgrp.texture);
	var pixel = new Uint8Array([150, 150, 150, 255]);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
	var image = new Image();
	image.onload = function () {
		tgrp.texture = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, tgrp.texture);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
		if (isPowerOf2(image.width) && isPowerOf2(image.height)) {
			gl.generateMipmap(gl.TEXTURE_2D);
		} else {
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		}
		tgrp.loaded = 1;
	};
	if (HDTextures) {
		image.src = "data/3D/textures/g" + n + "_waifu2x_noise-1_scale_x4.0.png";
	} else {
		image.src = "data/3D/textures/g" + n + ".png";
	}
}
function cartextures() {
	for (var i = 0; i < 19; i++) {
		carobj[i].nt = 2;
		carobj[i].texture = [];
		carobj[i].texture[0] = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, carobj[i].texture[0]);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cartexture[i]);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		var framebuffer = gl.createFramebuffer();
		gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, carobj[i].texture[0], 0);
		if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) == gl.FRAMEBUFFER_COMPLETE) {
			var pixels = new Uint8Array((textureResolution * textureResolution * 4));
			gl.readPixels(0, 0, textureResolution, textureResolution, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
			for (var p = 0; p < (textureResolution * textureResolution * 4); p += 4) {
				if ((pixels[p] == 116) && (pixels[p + 1] == 130) && (pixels[p + 2] == 140)) {
					pixels[p] = 92;
					pixels[p + 1] = 155;
					pixels[p + 2] = 184;
					pixels[p + 3] = 200;
				}
			}
			gl.bindTexture(gl.TEXTURE_2D, carobj[i].texture[0]);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, textureResolution, textureResolution, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		}
		gl.deleteFramebuffer(framebuffer);
	}
}
function gamecartextures() {
	for (var c = 0; c < ncars; c++) {
		var cObj = carobj[car[c].typ];
		if (cObj.loaded == 4) {
			gl.deleteTexture(cObj.texture[1]);
			cObj.texture[1] = null;
		}
		cObj.texture[1] = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, cObj.texture[1]);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cartexture[car[c].typ]);
		gl.generateMipmap(gl.TEXTURE_2D);

		if (!cObj.isLegacyRad) {
			var framebuffer = gl.createFramebuffer();
			gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
			gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, cObj.texture[1], 0);
			if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) == gl.FRAMEBUFFER_COMPLETE) {
				var pixels = new Uint8Array(textureResolution * textureResolution * 4);
				gl.readPixels(0, 0, textureResolution, textureResolution, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
				for (var p = 0; p < pixels.length; p += 4) {
					if (pixels[p] == 116 && pixels[p + 1] == 130 && pixels[p + 2] == 140) {
						pixels[p] = skyglass[0];
						pixels[p + 1] = skyglass[1];
						pixels[p + 2] = skyglass[2];
						pixels[p + 3] = 210;
					}
				}
				gl.bindTexture(gl.TEXTURE_2D, cObj.texture[1]);
				gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, textureResolution, textureResolution, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
				gl.generateMipmap(gl.TEXTURE_2D);

				// Cache clean + live CPU buffers so burn() and fixcar() never call gl.readPixels
				cObj.cleanPixels = new Uint8Array(pixels);
				cObj.livePixels = pixels;
			}
			gl.deleteFramebuffer(framebuffer);
		}
		cObj.ont = 1;
		cObj.loaded = 4;
	}
}
function groundtexture(n, r, g, b, huef, satf) {
	if (ground.loaded == 4) {
		gl.deleteTexture(ground.texture);
		ground.texture = null;
		for (var i = 6; i < 9; i++) {
			for (var j = 0; j < 5; j++) {
				gl.deleteTexture(dtexture[i][j]);
				dtexture[i][j] = null;
			}
		}
	}
	if (n == -1) {
		n = 0;
	}
	if (huef == -1) {
		huef = 0;
	}
	if (satf == -1) {
		satf = 0;
	}
	var hsl = rgbToHsl(r, g, b);
	ground.texture = gl.createTexture();
	gl.bindTexture(gl.TEXTURE_2D, ground.texture);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, grndimg[n]);
	gl.generateMipmap(gl.TEXTURE_2D);
	var framebuffer = gl.createFramebuffer();
	gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
	gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ground.texture, 0);
	if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) == gl.FRAMEBUFFER_COMPLETE) {
		var pixels = new Uint8Array((textureResolution * textureResolution * 4));
		gl.readPixels(0, 0, textureResolution, textureResolution, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
		for (var p = 0; p < (textureResolution * textureResolution * 4); p += 4) {
			var hue = (hsl[0] + ((1 - (pixels[p] / 188)) * huef));
			if (hue > 1) {
				hue -= 1;
			}
			if (hue < 0) {
				hue += 1;
			}
			var sat = (hsl[1] + ((1 - (pixels[p] / 188)) * satf));
			if (sat > 1) {
				sat = 1;
			}
			if (sat < 0) {
				sat = 0;
			}
			var bri = (hsl[2] * (pixels[p] / 192));
			if (bri > 1) {
				bri = 1;
			}
			if (bri < 0) {
				bri = 0;
			}
			var rgb = hslToRgb(hue, sat, bri);
			pixels[p] = rgb[0];
			pixels[p + 1] = rgb[1];
			pixels[p + 2] = rgb[2];
		}
		gl.bindTexture(gl.TEXTURE_2D, ground.texture);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, textureResolution, textureResolution, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
		gl.generateMipmap(gl.TEXTURE_2D);
	}
	gl.deleteFramebuffer(framebuffer);
	hsl[2] *= 1.2;
	if (hsl[2] > 1) {
		hsl[2] = 1;
	}
	var rgb = hslToRgb(hsl[0], hsl[1], hsl[2]);
	for (var i = 6; i < 9; i++) {
		dtexture[i] = [];
		for (var j = 0; j < 5; j++) {
			dtexture[i][j] = gl.createTexture();
			gl.bindTexture(gl.TEXTURE_2D, dtexture[i][j]);
			var ui = (i - 6);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, spritexture[ui]);
			gl.generateMipmap(gl.TEXTURE_2D);
			var framebuffer = gl.createFramebuffer();
			gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
			gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, dtexture[i][j], 0);
			if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) == gl.FRAMEBUFFER_COMPLETE) {
				var pixels = new Uint8Array((64 * 64 * 4));
				gl.readPixels(0, 0, 64, 64, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
				for (var p = 0; p < (64 * 64 * 4); p += 4) {
					pixels[p] = rgb[0];
					pixels[p + 1] = rgb[1];
					pixels[p + 2] = rgb[2];
					pixels[p + 3] *= (0.75 - (j * 0.15));
				}
				gl.bindTexture(gl.TEXTURE_2D, dtexture[i][j]);
				gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 64, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
				gl.generateMipmap(gl.TEXTURE_2D);
			}
			gl.deleteFramebuffer(framebuffer);
		}
	}
	ground.loaded = 4;
}
function skytexture(skyc, fogc, cloudsc, cloudtyp) {
	if (skydom.loaded == 4) {
		gl.deleteTexture(skydom.texture);
		skydom.texture = null;
	}
	var tempt = gl.createTexture();
	gl.bindTexture(gl.TEXTURE_2D, tempt);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, haloimg);
	var framebuffer = gl.createFramebuffer();
	gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
	gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tempt, 0);
	var hpixels = new Uint8Array((textureResolution * textureResolution * 4));
	if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) == gl.FRAMEBUFFER_COMPLETE) {
		gl.readPixels(0, 0, textureResolution, textureResolution, gl.RGBA, gl.UNSIGNED_BYTE, hpixels);
	}
	gl.deleteFramebuffer(framebuffer);
	gl.deleteTexture(tempt);
	skydom.texture = gl.createTexture();
	gl.bindTexture(gl.TEXTURE_2D, skydom.texture);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, skyimg[cloudtyp]);
	gl.generateMipmap(gl.TEXTURE_2D);
	framebuffer = gl.createFramebuffer();
	gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
	gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, skydom.texture, 0);
	if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) == gl.FRAMEBUFFER_COMPLETE) {
		var pixels = new Uint8Array((textureResolution * textureResolution * 4));
		gl.readPixels(0, 0, textureResolution, textureResolution, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
		for (var p = 0; p < (textureResolution * textureResolution * 4); p += 4) {
			var hfact = (hpixels[p] / 510);
			var fact = ((pixels[p] / 128) - (hfact * 2));
			if (fact > 1) {
				fact = 1;
			}
			if (fact < 0) {
				fact = 0;
			}
			pixels[p] = ((((skyc[0] * (1 - fact)) + (cloudsc[0] * fact)) * (1 - hfact)) + (fogc[0] * hfact));
			pixels[p + 1] = ((((skyc[1] * (1 - fact)) + (cloudsc[1] * fact)) * (1 - hfact)) + (fogc[1] * hfact));
			pixels[p + 2] = ((((skyc[2] * (1 - fact)) + (cloudsc[2] * fact)) * (1 - hfact)) + (fogc[2] * hfact));
		}
		gl.bindTexture(gl.TEXTURE_2D, skydom.texture);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, textureResolution, textureResolution, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
		gl.generateMipmap(gl.TEXTURE_2D);
	}
	gl.deleteFramebuffer(framebuffer);
	skydom.loaded = 4;
}
var dtexture = [];
var stexture = [];
function creatdustextures() {
	for (var i = 0; i < 6; i++) {
		dtexture[i] = [];
		for (var j = 0; j < 5; j++) {
			dtexture[i][j] = gl.createTexture();
			gl.bindTexture(gl.TEXTURE_2D, dtexture[i][j]);
			var ui = i;
			if (i >= 3) {
				ui = (i - 3);
			}
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, spritexture[ui]);
			gl.generateMipmap(gl.TEXTURE_2D);
			var framebuffer = gl.createFramebuffer();
			gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
			gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, dtexture[i][j], 0);
			if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) == gl.FRAMEBUFFER_COMPLETE) {
				var pixels = new Uint8Array((64 * 64 * 4));
				gl.readPixels(0, 0, 64, 64, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
				for (var p = 0; p < (64 * 64 * 4); p += 4) {
					if (i < 3) {
						pixels[p] = 192;
						pixels[p + 1] = 192;
						pixels[p + 2] = 192;
						pixels[p + 3] *= (0.5 - (j * 0.1));
					} else {
						pixels[p] = 228;
						pixels[p + 1] = 217;
						pixels[p + 2] = 192;
						pixels[p + 3] *= ((5 - j) / 5);
					}
				}
				gl.bindTexture(gl.TEXTURE_2D, dtexture[i][j]);
				gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 64, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
				gl.generateMipmap(gl.TEXTURE_2D);
			}
			gl.deleteFramebuffer(framebuffer);
		}
	}
	for (var i = 0; i < 3; i++) {
		stexture[i] = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, stexture[i]);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, spritexture[i]);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		var framebuffer = gl.createFramebuffer();
		gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, stexture[i], 0);
		if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) == gl.FRAMEBUFFER_COMPLETE) {
			var pixels = new Uint8Array((64 * 64 * 4));
			gl.readPixels(0, 0, 64, 64, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
			for (var p = 0; p < (64 * 64 * 4); p += 4) {
				pixels[p] = 65;
				pixels[p + 1] = 186;
				pixels[p + 2] = 255;
				pixels[p + 3] *= 0.5;
			}
			gl.bindTexture(gl.TEXTURE_2D, stexture[i]);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 64, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		}
		gl.deleteFramebuffer(framebuffer);
	}
}
var tired = [];
var tiren = [];
var tirel = [];
for (var i = 0; i < 19; i++) {
	tired[i] = [];
	tiren[i] = [];
	tirel[i] = [];
	for (var k = 0; k < 2; k++) {
		tired[i][k] = newrad3D();
		tiren[i][k] = newparticle();
		tirel[i][k] = newparticle();
	}
}
function wheel() {
	return {
		x: 0,
		y: 0,
		z: 0,
		mat: null,
		dist: 0
	};
}
var whl = [];
for (var i = 0; i < 19; i++) {
	whl[i] = [];
	for (var k = 0; k < 4; k++) {
		whl[i][k] = wheel();
	}
}
var wlx = [[5.7, 5.7], [4.28, 5.1], [6.5, 6.5], [6.9, 6.9], [5, 5], [6, 6], [5.7, 5.7], [4, 4.6], [6, 6], [6.1, 6.1], [6, 6], [5.916, 5.916], [6, 6], [5.5, 5.5], [9.2, 9.2], [6.8, 6.8], [8.4, 6.2], [5.9, 5.9], [6.6, 6.6]];
var wly = [[1.845, 1.845], [-1.36, -1.635], [1.13, 1.14], [0.51, 0.51], [1.52, 1.52], [0.882, 0.882], [3.06, 3.06], [1.9, 0.6], [2.88, 2.88], [4.59, 4.59], [-1.099, -1.099], [2.04, 2.04], [2.2, 2.2], [0.278, 0.278], [9.12, 9.12], [3.2, 3.2], [10.03, 10.03], [0.32, 0.32], [0, 0]];
var wlz = [[5.535, -14.76], [11.39, -11.9], [14.25, -7.22], [9.86, -12.58], [7.79, -7.79], [7.35, -13.524], [18.36, -8.16], [9.9, -5.1], [15.12, -7.2], [7.65, -15.147], [10.048, -9.42], [10.08, -11.34], [10.2, -8.5], [8.896, -11.954], [15.2, -18.43], [10.72, -10.72], [19.47, -7.08], [11.52, -13.44], [9.1, -12.922]];
var wlh = [[1.8, 1.8], [1.4, 1.6], [2.1, 2.1], [1.67, 1.67], [1.6, 1.6], [1.85, 1.85], [2.1, 2.1], [2.62, 3.55], [2.1, 2.1], [2.4, 2.4], [2, 2], [2, 2], [2, 2], [1.8, 1.8], [3, 3], [2, 2], [4.2, 4.2], [1.8, 1.8], [3.5, 3.5]];
function createwheels() {
	var wlw = [[1.8, 1.8], [2.2, 2.5], [2.2, 2.2], [1.9, 1.9], [2, 2], [1.9, 1.9], [2, 2], [2.9, 4], [1.8, 1.8], [2.1, 2.1], [2.1, 2.1], [2, 2], [2.5, 2.5], [1.8, 1.8], [3.2, 3.2], [2.3, 2.3], [5, 5], [2, 2], [4.4, 4.4]];
	var rmd = [[-0.15, -0.15], [0.6, 0.6], [-0.1, -0.1], [0.3, 0.3], [0.1, 0.1], [-0.1, -0.1], [0.7, 0.7], [1.1, 1.1], [0.9, 0.9], [-0.5, -0.5], [0.8, 0.8], [0.6, 0.6], [-3, -3], [0.5, 0.5], [1, 1], [0.8, 0.8], [1.3, 1.3], [0.8, 0.8], [0.4, 0.4]];
	for (var c = 0; c < 19; c++) {
		for (var k = 0; k < 2; k++) {
			tired[c][k].ni = (tiredisk.tri.length / 3);
			var indice = [];
			var vert = [];
			var norm = [];
			var texu = [];
			for (var i = 0; i < tired[c][k].ni; i++) {
				indice[i] = i;
				vert[(i * 3)] = (tiredisk.vrt[(tiredisk.tri[(i * 3)] * 3)] * wlh[c][k] * 1.05);
				vert[((i * 3) + 1)] = (tiredisk.vrt[((tiredisk.tri[(i * 3)] * 3) + 1)] * wlh[c][k] * 1.05);
				vert[((i * 3) + 2)] = (tiredisk.vrt[((tiredisk.tri[(i * 3)] * 3) + 2)] * wlw[c][k] * 1.1);
				if (tiredisk.tri[(i * 3)] == 12) {
					vert[((i * 3) + 2)] += rmd[c][k];
				}
				var tcrad = Math.sqrt((vert[(i * 3)] * vert[(i * 3)]) + (vert[((i * 3) + 1)] * vert[((i * 3) + 1)]) + (vert[((i * 3) + 2)] * vert[((i * 3) + 2)]));
				if (tcrad > tired[c][k].colrad) {
					tired[c][k].colrad = tcrad;
				}
				norm[(i * 3)] = tiredisk.nrm[(tiredisk.tri[((i * 3) + 1)] * 3)];
				norm[((i * 3) + 1)] = tiredisk.nrm[((tiredisk.tri[((i * 3) + 1)] * 3) + 1)];
				norm[((i * 3) + 2)] = tiredisk.nrm[((tiredisk.tri[((i * 3) + 1)] * 3) + 2)];
				texu[(i * 2)] = tiredisk.tex[(tiredisk.tri[((i * 3) + 2)] * 2)];
				texu[((i * 2) + 1)] = (1 - tiredisk.tex[((tiredisk.tri[((i * 3) + 2)] * 2) + 1)]);
			}
			tired[c][k].vbuf = gl.createBuffer();
			gl.bindBuffer(gl.ARRAY_BUFFER, tired[c][k].vbuf);
			gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vert), gl.STATIC_DRAW);
			tired[c][k].nbuf = gl.createBuffer();
			gl.bindBuffer(gl.ARRAY_BUFFER, tired[c][k].nbuf);
			gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(norm), gl.STATIC_DRAW);
			tired[c][k].tbuf = gl.createBuffer();
			gl.bindBuffer(gl.ARRAY_BUFFER, tired[c][k].tbuf);
			gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(texu), gl.STATIC_DRAW);
			tired[c][k].ibuf = gl.createBuffer();
			gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, tired[c][k].ibuf);
			gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indice), gl.STATIC_DRAW);
			tired[c][k].nt = 1;
			tired[c][k].mat = mat4.create();
			tired[c][k].alpha = 1;
			tired[c][k].texture = gl.createTexture();
			gl.bindTexture(gl.TEXTURE_2D, tired[c][k].texture);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tireimg[c]);
			if (isPowerOf2(tireimg[0].width) && isPowerOf2(tireimg[0].height)) {
				gl.generateMipmap(gl.TEXTURE_2D);
			} else {
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
			}
			tired[c][k].loaded = 1;
			tiren[c][k].ni = tire.indice.length;
			var vert = [];
			var norm = [];
			var col = [];
			for (var i = 0; i < (tire.vert.length / 3); i++) {
				vert[(i * 3)] = (tire.vert[(i * 3)] * 1.1 * wlh[c][k]);
				vert[((i * 3) + 1)] = (tire.vert[((i * 3) + 1)] * 1.1 * wlh[c][k]);
				vert[((i * 3) + 2)] = (tire.vert[((i * 3) + 2)] * 1.1 * wlw[c][k]);
				norm[(i * 3)] = -1;
				norm[((i * 3) + 1)] = 0;
				norm[((i * 3) + 2)] = 0;
				col[(i * 4)] = 0.02;
				col[((i * 4) + 1)] = 0.02;
				col[((i * 4) + 2)] = 0.02;
				col[((i * 4) + 3)] = 1
			}
			tiren[c][k].vbuf = gl.createBuffer();
			gl.bindBuffer(gl.ARRAY_BUFFER, tiren[c][k].vbuf);
			gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vert), gl.STATIC_DRAW);
			tiren[c][k].nbuf = gl.createBuffer();
			gl.bindBuffer(gl.ARRAY_BUFFER, tiren[c][k].nbuf);
			gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(norm), gl.STATIC_DRAW);
			tiren[c][k].cbuf = gl.createBuffer();
			gl.bindBuffer(gl.ARRAY_BUFFER, tiren[c][k].cbuf);
			gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(col), gl.STATIC_DRAW);
			tiren[c][k].ibuf = gl.createBuffer();
			gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, tiren[c][k].ibuf);
			gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(tire.indice), gl.STATIC_DRAW);
			tiren[c][k].mat = mat4.create();
			tiren[c][k].loaded = 1;
			tirel[c][k].ni = tirelow.indice.length;
			var vert = [];
			var col = [];
			for (var i = 0; i < (tirelow.vert.length / 3); i++) {
				vert[(i * 3)] = (tirelow.vert[(i * 3)] * 1.1 * wlh[c][k]);
				vert[((i * 3) + 1)] = (tirelow.vert[((i * 3) + 1)] * 1.1 * wlh[c][k]);
				vert[((i * 3) + 2)] = (tirelow.vert[((i * 3) + 2)] * 1.1 * wlw[c][k]);
				col[(i * 4)] = 0.02;
				col[((i * 4) + 1)] = 0.02;
				col[((i * 4) + 2)] = 0.02;
				col[((i * 4) + 3)] = 1;
			}
			tirel[c][k].vbuf = gl.createBuffer();
			gl.bindBuffer(gl.ARRAY_BUFFER, tirel[c][k].vbuf);
			gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vert), gl.STATIC_DRAW);
			tirel[c][k].cbuf = gl.createBuffer();
			gl.bindBuffer(gl.ARRAY_BUFFER, tirel[c][k].cbuf);
			gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(col), gl.STATIC_DRAW);
			tirel[c][k].ibuf = gl.createBuffer();
			gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, tirel[c][k].ibuf);
			gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(tirelow.indice), gl.STATIC_DRAW);
			tirel[c][k].mat = mat4.create();
			tirel[c][k].loaded = 1;
		}
	}
}


function setwheelspos() {
	for (var c = 0; c < ncars; c++) {
		var cn = car[c].typ;
		var cRad = carobj[cn];
		
		if (!car[c].whl) car[c].whl = cRad.visualWheels ? [] : [wheel(), wheel(), wheel(), wheel()];
		if (!car[c].whl.legacyWheels) car[c].whl.legacyWheels = [];
		var cWhl = car[c].whl;

		if (cRad.visualWheels) {
			if (cWhl.legacyWheels.length !== cRad.visualWheels.length) {
				cWhl.legacyWheels.length = cRad.visualWheels.length;
			}
			for (var w = 0; w < cRad.visualWheels.length; w++) {
				var vw = cRad.visualWheels[w].def;
				if (!cWhl.legacyWheels[w]) cWhl.legacyWheels[w] = { mat: mat4.create() };
				var lW = cWhl.legacyWheels[w];

				var steer = 0;
				if (vw.rotates === 11) steer = -car[c].wxz;
				if (vw.rotates === -11) steer = car[c].wxz;

				lW.x = car[c].x + (vw.x * car[c].mat[0]) - (vw.y * car[c].mat[4]) + (vw.z * car[c].mat[8]);
				lW.y = car[c].y + (vw.x * car[c].mat[1]) - (vw.y * car[c].mat[5]) + (vw.z * car[c].mat[9]);
				lW.z = car[c].z + (vw.x * car[c].mat[2]) - (vw.y * car[c].mat[6]) + (vw.z * car[c].mat[10]);

				for (var k = 0; k < 12; k++) lW.mat[k] = car[c].mat[k];

				mat4.rotate(lW.mat, lW.mat, (steer * (Math.PI / 180)), [0, 1, 0]);
				mat4.rotate(lW.mat, lW.mat, (car[c].wzy * (Math.PI / 180)), [-1, 0, 0]);
			}
		} else {
			if (cWhl.length < 4) {
				for (var j = cWhl.length; j < 4; j++) cWhl[j] = wheel();
			}
			cWhl[0].x = (car[c].x - (wlx[cn][0] * car[c].mat[0]) - (wly[cn][0] * car[c].mat[4]) + (wlz[cn][0] * car[c].mat[8]));
			cWhl[0].y = (car[c].y - (wlx[cn][0] * car[c].mat[1]) - (wly[cn][0] * car[c].mat[5]) + (wlz[cn][0] * car[c].mat[9]));
			cWhl[0].z = (car[c].z - (wlx[cn][0] * car[c].mat[2]) - (wly[cn][0] * car[c].mat[6]) + (wlz[cn][0] * car[c].mat[10]));
			if (!cWhl[0].mat) cWhl[0].mat = mat4.create();
			for (var k = 0; k < 12; k++) cWhl[0].mat[k] = car[c].mat[k];
			mat4.rotate(cWhl[0].mat, cWhl[0].mat, ((90 - car[c].wxz) * (Math.PI / 180)), [0, 1, 0]);
			mat4.rotate(cWhl[0].mat, cWhl[0].mat, (car[c].wzy * (Math.PI / 180)), [0, 0, -1]);

			cWhl[1].x = (car[c].x + (wlx[cn][0] * car[c].mat[0]) - (wly[cn][0] * car[c].mat[4]) + (wlz[cn][0] * car[c].mat[8]));
			cWhl[1].y = (car[c].y + (wlx[cn][0] * car[c].mat[1]) - (wly[cn][0] * car[c].mat[5]) + (wlz[cn][0] * car[c].mat[9]));
			cWhl[1].z = (car[c].z + (wlx[cn][0] * car[c].mat[2]) - (wly[cn][0] * car[c].mat[6]) + (wlz[cn][0] * car[c].mat[10]));
			if (!cWhl[1].mat) cWhl[1].mat = mat4.create();
			for (var k = 0; k < 12; k++) cWhl[1].mat[k] = car[c].mat[k];
			mat4.rotate(cWhl[1].mat, cWhl[1].mat, ((-90 - car[c].wxz) * (Math.PI / 180)), [0, 1, 0]);
			mat4.rotate(cWhl[1].mat, cWhl[1].mat, (car[c].wzy * (Math.PI / 180)), [0, 0, 1]);

			cWhl[2].x = (car[c].x - (wlx[cn][1] * car[c].mat[0]) - (wly[cn][1] * car[c].mat[4]) + (wlz[cn][1] * car[c].mat[8]));
			cWhl[2].y = (car[c].y - (wlx[cn][1] * car[c].mat[1]) - (wly[cn][1] * car[c].mat[5]) + (wlz[cn][1] * car[c].mat[9]));
			cWhl[2].z = (car[c].z - (wlx[cn][1] * car[c].mat[2]) - (wly[cn][1] * car[c].mat[6]) + (wlz[cn][1] * car[c].mat[10]));
			if (!cWhl[2].mat) cWhl[2].mat = mat4.create();
			for (var k = 0; k < 12; k++) cWhl[2].mat[k] = car[c].mat[k];
			mat4.rotate(cWhl[2].mat, cWhl[2].mat, (90 * (Math.PI / 180)), [0, 1, 0]);
			mat4.rotate(cWhl[2].mat, cWhl[2].mat, (car[c].wzy * (Math.PI / 180)), [0, 0, -1]);

			cWhl[3].x = (car[c].x + (wlx[cn][1] * car[c].mat[0]) - (wly[cn][1] * car[c].mat[4]) + (wlz[cn][1] * car[c].mat[8]));
			cWhl[3].y = (car[c].y + (wlx[cn][1] * car[c].mat[1]) - (wly[cn][1] * car[c].mat[5]) + (wlz[cn][1] * car[c].mat[9]));
			cWhl[3].z = (car[c].z + (wlx[cn][1] * car[c].mat[2]) - (wly[cn][1] * car[c].mat[6]) + (wlz[cn][1] * car[c].mat[10]));
			if (!cWhl[3].mat) cWhl[3].mat = mat4.create();
			for (var k = 0; k < 12; k++) cWhl[3].mat[k] = car[c].mat[k];
			mat4.rotate(cWhl[3].mat, cWhl[3].mat, (-90 * (Math.PI / 180)), [0, 1, 0]);
			mat4.rotate(cWhl[3].mat, cWhl[3].mat, (car[c].wzy * (Math.PI / 180)), [0, 0, 1]);
			
			for (var j = 0; j < cWhl.length; j++) {
				cWhl[j].dist = pyd(cWhl[j].x, camx, cWhl[j].y, camy, cWhl[j].z, camz);
			}
		}
	}
}


var shadadj = [6.5, -2, -4, 0, 0, 2.5, -6.9, -7, -2.5, 3.5, -1.5, 1, -0.5, 2.5, 1, -1, -10, 1.1, 2.8];
function shadoworks() {
	for (var c = 0; c < ncars; c++) {
		var cat = 0.5;
		if (Math.abs(car[c].mat[9]) > Math.abs(car[c].mat[1])) {
			cat = 0.4;
		}
		if (Math.abs(car[c].mat[5]) < cat) {
			if (Math.abs(car[c].mat[9]) > Math.abs(car[c].mat[1])) {
				shad[car[c].typ].x = car[c].x;
				shad[car[c].typ].z = car[c].z;
				shad[car[c].typ].ont = 2;
				shad[car[c].typ].mat[0] = car[c].mat[0];
				shad[car[c].typ].mat[2] = car[c].mat[2];
				shad[car[c].typ].mat[4] = car[c].mat[8];
				shad[car[c].typ].mat[6] = car[c].mat[10];
				shad[car[c].typ].mat[8] = -car[c].mat[4];
				shad[car[c].typ].mat[10] = -car[c].mat[6];
			} else {
				shad[car[c].typ].x = (car[c].x - (shadadj[car[c].typ] * car[c].mat[8]));
				shad[car[c].typ].z = (car[c].z - (shadadj[car[c].typ] * car[c].mat[10]));
				shad[car[c].typ].ont = 1;
				shad[car[c].typ].mat[0] = car[c].mat[8];
				shad[car[c].typ].mat[2] = car[c].mat[10];
				shad[car[c].typ].mat[4] = car[c].mat[0];
				shad[car[c].typ].mat[6] = car[c].mat[2];
				shad[car[c].typ].mat[8] = -car[c].mat[4];
				shad[car[c].typ].mat[10] = -car[c].mat[6];
			}
		} else {
			shad[car[c].typ].x = (car[c].x - (shadadj[car[c].typ] * car[c].mat[8]));
			shad[car[c].typ].z = (car[c].z - (shadadj[car[c].typ] * car[c].mat[10]));
			shad[car[c].typ].ont = 0;
			shad[car[c].typ].mat[0] = car[c].mat[8];
			shad[car[c].typ].mat[2] = car[c].mat[10];
			shad[car[c].typ].mat[4] = car[c].mat[4];
			shad[car[c].typ].mat[6] = car[c].mat[6];
			shad[car[c].typ].mat[8] = car[c].mat[0];
			shad[car[c].typ].mat[10] = car[c].mat[2];
		}
		shad[car[c].typ].intershad = false;
		shad[car[c].typ].y = 0.4;
		shad[car[c].typ].mat[1] = 0;
		shad[car[c].typ].mat[5] = 1;
		shad[car[c].typ].mat[9] = 0;
		for (var i = 0; i < nb; i++) {
			if (build[obo[i].typ].intershad) {
				build[obo[i].typ].x = obo[i].x;
				build[obo[i].typ].y = obo[i].y;
				build[obo[i].typ].z = obo[i].z;
				build[obo[i].typ].mat = obo[i].mat;
				shadowmap(car[c], shad[car[c].typ], build[obo[i].typ]);
			}
		}
	}
}
function shadowmap(crft, shd, rad) {
	if ((Math.abs(crft.x - rad.x) < (carobj[crft.typ].colrad + rad.colrad)) && (Math.abs(crft.z - rad.z) < (carobj[crft.typ].colrad + rad.colrad))) {
		var snormx = 0;
		var snormy = 0;
		var snormz = 0;
		for (var i = 0; i < (rad.ni / 3); i++) {
			var vertx = [];
			var verty = [];
			var vertz = [];
			for (var v = 0; v < 3; v++) {
				var vp = rad.tri[((i * 9) + (v * 3))];
				vertx[v] = ( - (rad.vrt[(vp * 3)] * rad.mat[0]) + (rad.vrt[((vp * 3) + 2)] * rad.mat[8]));
				verty[v] = rad.vrt[((vp * 3) + 1)];
				vertz[v] = ((rad.vrt[((vp * 3) + 2)] * rad.mat[10]) - (rad.vrt[(vp * 3)] * rad.mat[2]));
			}
			var areaOrig = Math.abs(((vertx[1] - vertx[0]) * (vertz[2] - vertz[0])) - ((vertx[2] - vertx[0]) * (vertz[1] - vertz[0])));
			var px = (shd.x - rad.x);
			var pz = (shd.z - rad.z);
			var area1 = Math.abs(((vertx[0] - px) * (vertz[1] - pz)) - ((vertx[1] - px) * (vertz[0] - pz)));
			var area2 = Math.abs(((vertx[1] - px) * (vertz[2] - pz)) - ((vertx[2] - px) * (vertz[1] - pz)));
			var area3 = Math.abs(((vertx[2] - px) * (vertz[0] - pz)) - ((vertx[0] - px) * (vertz[2] - pz)));
			if ((area1 + area2 + area3) <= (areaOrig + 10)) {
				var vp = rad.tri[((i * 9) + 1)];
				if (rad.nrm[((vp * 3) + 1)] > 0.06) {
					var fct = 0;
					if ((vertz[0] - vertz[1]) != 0) {
						fct = ((shd.z - (vertz[1] + rad.z)) / (vertz[0] - vertz[1]));
					} else {
						fct = 0;
					}
					var lx = (vertx[1] + ((vertx[0] - vertx[1]) * fct));
					var ly = (verty[1] + ((verty[0] - verty[1]) * fct));
					if ((vertz[0] - vertz[2]) != 0) {
						fct = ((shd.z - (vertz[2] + rad.z)) / (vertz[0] - vertz[2]));
					} else {
						fct = 0;
					}
					var tx = (vertx[2] + ((vertx[0] - vertx[2]) * fct));
					var ty = (verty[2] + ((verty[0] - verty[2]) * fct));
					if ((tx - lx) != 0) {
						fct = ((shd.x - (lx + rad.x)) / (tx - lx));
					} else {
						fct = 0;
					}
					var shdy = (ly + ((ty - ly) * fct));
					if ((shdy < crft.y) && (shdy > (shd.y - 0.5))) {
						var nx = rad.nrm[(vp * 3)];
						var ny = rad.nrm[((vp * 3) + 1)];
						var nz = rad.nrm[((vp * 3) + 2)];
						var n_len = Math.sqrt(nx * nx + ny * ny + nz * nz);
						if (n_len > 1e-5) {
							nx /= n_len;
							ny /= n_len;
							nz /= n_len;
						}
						snormx = ( - (nx * rad.mat[0]) + (nz * rad.mat[8]));
						snormy = ny;
						snormz = ((nz * rad.mat[10]) - (nx * rad.mat[2]));
					if (Math.abs(snormy) > 0.1) {
							var diz = -1;
							if (shd.ont == 0) {
								if (crft.mat[5] < 0) {
									diz = 1;
								}
							}
							if (shd.ont == 1) {
								if (crft.mat[1] < 0) {
									diz = 1;
								}
							}
							if (shd.ont == 2) {
								if (crft.mat[9] > 0) {
									diz = 1;
								}
							}
							shd.mat[1] = ( - (snormx * shd.mat[0]) + (diz * snormz * shd.mat[8]));
							shd.mat[5] = snormy;
							shd.mat[9] = ( - (snormz * shd.mat[10]) + (diz * snormx * shd.mat[2]));
							shd.y = shdy;
							shd.intershad = true;
						}
					}
				}
			}
		}
	}
}
var spark = [];
for (var s = 0; s < 6; s++) {
	spark[s] = newparticle();
}
function createsparks() {
	var neg = 1;
	for (var s = 0; s < 6; s++) {
		if (spark[s].loaded == 1) {
			gl.deleteBuffer(spark[s].vbuf);
			spark[s].vbuf = null;
			gl.deleteBuffer(spark[s].cbuf);
			spark[s].cbuf = null;
			gl.deleteBuffer(spark[s].ibuf);
			spark[s].ibuf = null;
		}
		var vert = [];
		var indice = [];
		var von = (Math.random() * 1);
		var negvon = 1;
		if (Math.random() > Math.random()) {
			negvon = -1;
		}
		var varn = (20 + (Math.random() * 10));
		var size = (0.2 + (s * 0.04));
		var ox = [(-0.5 * size), (0.5 * size), 0];
		var oy = [(0.5 * neg * size), (-0.5 * neg * size), 0];
		var oz = [(von * negvon * size), (-von * negvon * size), -varn];
		if (neg == 1) {
			neg = -1;
		} else {
			neg = 1;
		}
		for (var i = 0; i < 3; i++) {
			indice[i] = i;
			vert[(i * 3)] = ox[i];
			vert[((i * 3) + 1)] = oy[i];
			vert[((i * 3) + 2)] = oz[i];
		}
		var col = [(1 + (1 * snap[0])), (0.77 + (0.77 * snap[1])), 0, 1, (1 + (1 * snap[0])), (0.77 + (0.77 * snap[1])), 0, 1, (1 + (1 * snap[0])), 0, 0, 0.4];
		spark[s].ni = 3;
		spark[s].vbuf = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, spark[s].vbuf);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vert), gl.STATIC_DRAW);
		spark[s].cbuf = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, spark[s].cbuf);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(col), gl.STATIC_DRAW);
		spark[s].ibuf = gl.createBuffer();
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, spark[s].ibuf);
		gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indice), gl.STATIC_DRAW);
		spark[s].alpha = true;
		spark[s].mat = mat4.create();
		spark[s].x = (s * 10);
		spark[s].y = 5;
		spark[s].loaded = 1;
	}
}
function colorcptext() {
	gl.deleteBuffer(cptext.cbuf);
	cptext.cbuf = null;
	var cupr = [62, 160, 252, 192];
	var cdnr = [211, 234, 255, 192];
	for (var k = 0; k < 3; k++) {
		cupr[i] += (cupr[i] * snap[i]);
		if (cupr[i] < 0) {
			cupr[i] = 0;
		}
		if (cupr[i] > 255) {
			cupr[i] = 255;
		}
		cdnr[i] += (cdnr[i] * snap[i]);
		if (cdnr[i] < 0) {
			cdnr[i] = 0;
		}
		if (cdnr[i] > 255) {
			cdnr[i] = 255;
		}
	}
	var col = [];
	for (var i = 0; i < (cptext.vert.length / 3); i++) {
		if (cptext.vert[((i * 3) + 1)] < 0) {
			for (var k = 0; k < 4; k++) {
				col[((i * 4) + k)] = (cupr[k] / 255);
			}
		} else {
			for (var k = 0; k < 4; k++) {
				col[((i * 4) + k)] = (cdnr[k] / 255);
			}
		}
	}
	cptext.cbuf = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, cptext.cbuf);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(col), gl.STATIC_DRAW);
}
function colorbgst() {
	gl.deleteBuffer(bgst.cbuf);
	bgst.cbuf = null;
	var r = Math.floor(128 - (128 * snap[0]));
	if (r > 255) {
		r = 255;
	}
	if (r < 0) {
		r = 0;
	}
	var g = Math.floor(128 - (128 * snap[1]));
	if (g > 255) {
		g = 255;
	}
	if (g < 0) {
		g = 0;
	}
	var b = Math.floor(128 - (128 * snap[2]));
	if (b > 255) {
		b = 255;
	}
	if (b < 0) {
		b = 0;
	}
	var hsl = rgbToHsl(r, g, b);
	var rgb1 = hslToRgb(hsl[0], 1, 0.94);
	rgb1[3] = 255;
	var rgb2 = hslToRgb(hsl[0], 1, 0.7);
	rgb2[3] = 255;
	var col = [];
	for (var i = 0; i < (cptext.vert.length / 3); i++) {
		if (i == 0) {
			for (var k = 0; k < 4; k++) {
				col[((i * 4) + k)] = (rgb1[k] / 255);
			}
		} else {
			for (var k = 0; k < 4; k++) {
				col[((i * 4) + k)] = (rgb2[k] / 255);
			}
		}
	}
	bgst.cbuf = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, bgst.cbuf);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(col), gl.STATIC_DRAW);
}
function colorbgstforend() {
	gl.deleteBuffer(bgst.cbuf);
	bgst.cbuf = null;
	var r = Math.floor(128 - (128 * snap[0]));
	if (r > 255) {
		r = 255;
	}
	if (r < 0) {
		r = 0;
	}
	var g = Math.floor(128 - (128 * snap[1]));
	if (g > 255) {
		g = 255;
	}
	if (g < 0) {
		g = 0;
	}
	var b = Math.floor(128 - (128 * snap[2]));
	if (b > 255) {
		b = 255;
	}
	if (b < 0) {
		b = 0;
	}
	var hsl = rgbToHsl(r, g, b);
	var rgb1 = hslToRgb(hsl[0], 0.4, 0.15);
	rgb1[3] = 255;
	var rgb2 = hslToRgb(hsl[0], 0.4, 0.1);
	rgb2[3] = 255;
	var col = [];
	for (var i = 0; i < (cptext.vert.length / 3); i++) {
		if (i == 0) {
			for (var k = 0; k < 4; k++) {
				col[((i * 4) + k)] = (rgb1[k] / 255);
			}
		} else {
			for (var k = 0; k < 4; k++) {
				col[((i * 4) + k)] = (rgb2[k] / 255);
			}
		}
	}
	bgst.cbuf = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, bgst.cbuf);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(col), gl.STATIC_DRAW);
}
function drawparticle(rad, ox, oy, oz, omat) {
	if (rad.loaded) {
		if (rad.alpha) {
			gl.enable(gl.BLEND);
			gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
		}
		
		// Use interpolated overrides if provided, otherwise use the object's raw state
		var rx = ox !== undefined ? ox : rad.x;
		var ry = oy !== undefined ? oy : rad.y;
		var rz = oz !== undefined ? oz : rad.z;
		var rmat = omat !== undefined ? omat : rad.mat;
		if (rmat == null) rmat = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];

		// Build a temporary ModelView matrix for the shader so we don't mutate the original!
		var mvMat = _drawMvMat;
		for (var i = 0; i < 16; i++) mvMat[i] = rmat[i];
		mvMat[12] = (rx - camx);
		mvMat[13] = (ry - camy);
		mvMat[14] = (rz - camz);

		gl.useProgram(programInfo[0].program);
		if (programInfo[0].attribLocations.vertexNormal !== -1) {
			gl.disableVertexAttribArray(programInfo[0].attribLocations.vertexNormal);
			gl.vertexAttrib3f(programInfo[0].attribLocations.vertexNormal, 0.0, 1.0, 0.0);
		}
		gl.bindBuffer(gl.ARRAY_BUFFER, rad.vbuf);
		gl.vertexAttribPointer(programInfo[0].attribLocations.vertexPosition, 3, gl.FLOAT, false, 0, 0);
		gl.enableVertexAttribArray(programInfo[0].attribLocations.vertexPosition);

		gl.bindBuffer(gl.ARRAY_BUFFER, rad.cbuf);
		gl.vertexAttribPointer(programInfo[0].attribLocations.vertexColor, 4, gl.FLOAT, false, 0, 0);
		gl.enableVertexAttribArray(programInfo[0].attribLocations.vertexColor);

		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, rad.ibuf);
		if (programInfo[0].uniformLocations.uEnableShadows) gl.uniform1f(programInfo[0].uniformLocations.uEnableShadows, 0.0);
		
		gl.uniformMatrix4fv(programInfo[0].uniformLocations.projectionMatrix, false, cmat);
		gl.uniformMatrix4fv(programInfo[0].uniformLocations.modelViewMatrix, false, mvMat);
		gl.drawElements(gl.TRIANGLES, rad.ni, gl.UNSIGNED_SHORT, 0);
		
		if (rad.alpha) gl.disable(gl.BLEND);
	}
}

var _drawMvMat = new Float32Array(16);
var _drawWorldMat = new Float32Array(16);
var _drawNormalMat = new Float32Array(16);
var _identityMat = new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
function drawrad3D(rad, ox, oy, oz, omat, forceUnlit) {
	if (!rad.loaded) return;
	lastCPActive = (onlastcheck && rad.isLastCP);

	if (rad.alpha) {
		gl.enable(gl.BLEND);
		if (rad.alpha == 1) gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
		if (rad.alpha == 2) gl.blendFunc(gl.ONE_MINUS_CONSTANT_COLOR, gl.DST_COLOR);
		if (rad.alpha == 3) gl.blendFunc(gl.ONE_MINUS_CONSTANT_COLOR, gl.DST_ALPHA);
	} else {
		gl.disable(gl.BLEND);
	}

	var pro = 1;
	if (rad.cbuf) pro = 5; 
	else {
		if (rad.ownshade) pro = 2;
		if (rad.ownlight) { pro = 3; if (rad.ownshade) pro = 4; }
	}

	// Use interpolated overrides if provided, otherwise use the object's raw state
	var rx = ox !== undefined ? ox : rad.x;
	var ry = oy !== undefined ? oy : rad.y;
	var rz = oz !== undefined ? oz : rad.z;
	var rmat = omat !== undefined ? omat : rad.mat;
	if (rmat == null) rmat = _identityMat;

	// Build the Matrix
	var mvMat = _drawMvMat;
	if (window.isShadowPass) {
		var worldMat = _drawWorldMat;
		for (var i = 0; i < 16; i++) worldMat[i] = rmat[i];
		worldMat[12] = rx; worldMat[13] = ry; worldMat[14] = rz;
		mat4.multiply(mvMat, window.activeLightViewMatrix, worldMat);
	} else {
		for(var i=0; i<16; i++) mvMat[i] = rmat[i];
		mvMat[12] = (rx - camx); mvMat[13] = (ry - camy); mvMat[14] = (rz - camz);
	}

	var activePro = window.isShadowPass ? 8 : pro;
	
	// --- EARLY EXIT FOR SHADOW PASS (ULTRA FAST) ---
	if (activePro === 8) {
		gl.useProgram(programInfo[8].program);
		
		gl.bindBuffer(gl.ARRAY_BUFFER, rad.vbuf);
		gl.vertexAttribPointer(programInfo[8].attribLocations.vertexPosition, 3, gl.FLOAT, false, 0, 0);
		gl.enableVertexAttribArray(programInfo[8].attribLocations.vertexPosition);
		
		// BIND NORMALS: Required so the Shadow Shader can check if it's the "FINISH" text!
		if (rad.nbuf && programInfo[8].attribLocations.vertexNormal !== -1) {
			gl.bindBuffer(gl.ARRAY_BUFFER, rad.nbuf);
			gl.vertexAttribPointer(programInfo[8].attribLocations.vertexNormal, 3, gl.FLOAT, false, 0, 0);
			gl.enableVertexAttribArray(programInfo[8].attribLocations.vertexNormal);
		}
		
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, rad.ibuf); 
		
		gl.uniformMatrix4fv(programInfo[8].uniformLocations.projectionMatrix, false, cmat);
		gl.uniformMatrix4fv(programInfo[8].uniformLocations.modelViewMatrix, false, mvMat);
		
		// PASS CHECKPOINT STATE: So the shadow knows if the FINISH text should be rendered!
		if (programInfo[8].uniformLocations.uLastCheckRemaining) {
			gl.uniform1f(programInfo[8].uniformLocations.uLastCheckRemaining, lastCPActive ? 1.0 : 0.0);
		}
		
		if (rad.use32Int) gl.drawElements(gl.TRIANGLES, rad.ni, gl.UNSIGNED_INT, 0);
		else gl.drawElements(gl.TRIANGLES, rad.ni, gl.UNSIGNED_SHORT, 0);
		return; 
	}
	// -----------------------------------------------

	// Normal render setup...
	gl.useProgram(programInfo[activePro].program);

	// --- RESTORED: NORMAL MATRIX CALCULATION ---
	var normalMatrix = null;
	if (pro === 1 || pro === 5 || pro === 0) { 
		normalMatrix = _drawNormalMat;
		mat4.invert(normalMatrix, mvMat);
		mat4.transpose(normalMatrix, normalMatrix);
	}
	// -------------------------------------------

	// --- FIX 2: RESTORED MAIN BUFFER BINDINGS ---
	gl.bindBuffer(gl.ARRAY_BUFFER, rad.vbuf);
	gl.vertexAttribPointer(programInfo[pro].attribLocations.vertexPosition, 3, gl.FLOAT, false, 0, 0);
	gl.enableVertexAttribArray(programInfo[pro].attribLocations.vertexPosition);

	if (pro === 1 || pro === 5 || pro === 0) {
		gl.bindBuffer(gl.ARRAY_BUFFER, rad.nbuf);
		gl.vertexAttribPointer(programInfo[pro].attribLocations.vertexNormal, 3, gl.FLOAT, false, 0, 0);
		gl.enableVertexAttribArray(programInfo[pro].attribLocations.vertexNormal);
	}

	if (pro === 0 || pro === 5) {
		gl.bindBuffer(gl.ARRAY_BUFFER, rad.cbuf);
		gl.vertexAttribPointer(programInfo[pro].attribLocations.vertexColor, 4, gl.FLOAT, false, 0, 0);
		gl.enableVertexAttribArray(programInfo[pro].attribLocations.vertexColor);
	} else {
		gl.bindBuffer(gl.ARRAY_BUFFER, rad.tbuf);
		gl.vertexAttribPointer(programInfo[pro].attribLocations.textureCoord, 2, gl.FLOAT, false, 0, 0);
		gl.enableVertexAttribArray(programInfo[pro].attribLocations.textureCoord);
	}

	gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, rad.ibuf);
	// --------------------------------------------

	if (pro == 5) {
		if (programInfo[5].uniformLocations.applySnapFilter) gl.uniform1f(programInfo[5].uniformLocations.applySnapFilter, stageLightsOn ? 0.0 : 1.0);
		if (programInfo[5].uniformLocations.uBraking) gl.uniform1f(programInfo[5].uniformLocations.uBraking, rad.isBraking ? 1.0 : 0.0);
		if (programInfo[5].uniformLocations.uTime) gl.uniform1f(programInfo[5].uniformLocations.uTime, chkflk); 
		if (programInfo[5].uniformLocations.uLastCheckRemaining) gl.uniform1f(programInfo[5].uniformLocations.uLastCheckRemaining, lastCPActive ? 1.0 : 0.0);
		if (programInfo[5].uniformLocations.uAutoFlip) gl.uniform1f(programInfo[5].uniformLocations.uAutoFlip, rad.isCheckpoint ? 1.0 : 0.0);
		if (programInfo[5].uniformLocations.uDisableFog !== undefined) gl.uniform1f(programInfo[5].uniformLocations.uDisableFog, rad.disableFog ? 1.0 : 0.0);
		if (programInfo[5].uniformLocations.uUnlit) {
			var allowPolyUnlit = forceUnlit && (!rad.isCheckpoint || checkpointPolyGlow);
			var isUnlit = (rad.ownshade || allowPolyUnlit) ? 1.0 : 0.0;
			gl.uniform1f(programInfo[5].uniformLocations.uUnlit, isUnlit);
		}
		if (programInfo[5].uniformLocations.uForceRedBrakes) {
			gl.uniform1f(programInfo[5].uniformLocations.uForceRedBrakes, forceRedBrakeLights ? 1.0 : 0.0);
		}
		if (programInfo[5].uniformLocations.uUsesSpecialLighting) {
			gl.uniform1f(programInfo[5].uniformLocations.uUsesSpecialLighting, rad.usesSpecialLighting ? 0.0 : 1.0);
		}
		if (programInfo[5].uniformLocations.uStrictShader) {
			gl.uniform1f(programInfo[5].uniformLocations.uStrictShader, rad.strictShader ? 1.0 : 0.0);
		}

		// --- ADDED PROCEDURAL BLEND MODE SELECTION ---
		var envMode = 0.0;
		if (rad === skydom) envMode = 1.0;
		else if (rad === ground || rad.isGround || (window.proceduralBaseFloor && rad === window.proceduralBaseFloor)) envMode = 2.0;else if (rad === ground || (window.proceduralBaseFloor && rad === window.proceduralBaseFloor)) envMode = 2.0;
		else if (window.proceduralClouds && rad === window.proceduralClouds) envMode = 3.0;
		else if (window.proceduralMountains && rad === window.proceduralMountains) envMode = 4.0;
		else if (rad.isParticle) envMode = 5.0; // NEW: Protects transparent particles from the Glass Shader!
		if (programInfo[5].uniformLocations.uEnvBlendMode) {
			gl.uniform1f(programInfo[5].uniformLocations.uEnvBlendMode, envMode);
		}
	}

	gl.uniformMatrix4fv(programInfo[pro].uniformLocations.projectionMatrix, false, cmat);
	gl.uniformMatrix4fv(programInfo[pro].uniformLocations.modelViewMatrix, false, mvMat); // Use temp matrix
	if (pro == 1 || pro == 5) {
		gl.uniformMatrix4fv(programInfo[pro].uniformLocations.normalMatrix, false, normalMatrix);
	}
	
	var shadowsActive = (window.useRaycastShadows && window.shadowMapNear && window.shadowMapFar && (gameState == 7 || gameState == 8 || gameState == 9 || gameState == 10));
	var texelDepthNear = ((window.shadowAreaNear * 2.0) / window.shadowResolution) / 2999.0;
	var texelDepthFar  = ((window.shadowAreaFar  * 2.0) / window.shadowResolution) / 2999.0;

	if (pro >= 0 && pro <= 5) {
		if (programInfo[pro].uniformLocations.uEnableShadows) {
			gl.uniform1f(programInfo[pro].uniformLocations.uEnableShadows, shadowsActive ? 1.0 : 0.0);
		}
		if (shadowsActive) {
			if (normalMatrix && programInfo[pro].uniformLocations.normalMatrix) gl.uniformMatrix4fv(programInfo[pro].uniformLocations.normalMatrix, false, normalMatrix);
			if (programInfo[pro].uniformLocations.uLightSpaceMatrixNear) gl.uniformMatrix4fv(programInfo[pro].uniformLocations.uLightSpaceMatrixNear, false, window.uLightSpaceMatrixNear);
			if (programInfo[pro].uniformLocations.uLightSpaceMatrixFar) gl.uniformMatrix4fv(programInfo[pro].uniformLocations.uLightSpaceMatrixFar, false, window.uLightSpaceMatrixFar);
			if (programInfo[pro].uniformLocations.uCamPos) gl.uniform3f(programInfo[pro].uniformLocations.uCamPos, camx, camy, camz);
			if (programInfo[pro].uniformLocations.uShadowTexelNear) gl.uniform1f(programInfo[pro].uniformLocations.uShadowTexelNear, texelDepthNear);
			if (programInfo[pro].uniformLocations.uShadowTexelFar) gl.uniform1f(programInfo[pro].uniformLocations.uShadowTexelFar, texelDepthFar);
			
			gl.activeTexture(gl.TEXTURE1);
			gl.bindTexture(gl.TEXTURE_2D, window.shadowMapNear);
			if (programInfo[pro].uniformLocations.uShadowMapNear) gl.uniform1i(programInfo[pro].uniformLocations.uShadowMapNear, 1);
			
			gl.activeTexture(gl.TEXTURE2);
			gl.bindTexture(gl.TEXTURE_2D, window.shadowMapFar);
			if (programInfo[pro].uniformLocations.uShadowMapFar) gl.uniform1i(programInfo[pro].uniformLocations.uShadowMapFar, 2);
		}
	}

	if (pro !== 0 && pro !== 5) {
		gl.activeTexture(gl.TEXTURE0);
		if (!rad.tgn) {
			if (rad.nt == 1) gl.bindTexture(gl.TEXTURE_2D, rad.texture);
			else gl.bindTexture(gl.TEXTURE_2D, rad.texture[rad.ont]);
		} else gl.bindTexture(gl.TEXTURE_2D, tgroup[(rad.tgn - 1)].texture);
		gl.uniform1i(programInfo[pro].uniformLocations.uSampler, 0);
	}
	
	// --- 1. DYNAMIC POLYGON OFFSET ---
	// If rad.depthOrder is provided, we subtract 1.0 native depth unit per index.
	// Piece #100 gets -100 units, pulling its Z-buffer rendering perfectly on top of Piece #99!
	var polyUnits = 0.1;
	if (rad.depthOrder !== undefined) {
		polyUnits = 0.1 - (rad.depthOrder * 1.0);
	}
	


	// 2. Draw the solid mesh!
	if (rad.use32Int) gl.drawElements(gl.TRIANGLES, rad.ni, gl.UNSIGNED_INT, 0);
	else gl.drawElements(gl.TRIANGLES, rad.ni, gl.UNSIGNED_SHORT, 0);



	// === BLACK OUTLINES FOR LEGACY .rad MODELS ===
	if (rad.hasEdges && rad.edgebuf && rad.edgeColorBuf) {
		
		// --- DISTANCE CULLING LOGIC ---
		var MAX_OUTLINE_DISTANCE = 2000.0; // Tweak this! (8000 is roughly when fog gets thick)
		
		// Calculate the squared distance from the camera to the object
		var distSq = (rx - camx) * (rx - camx) + (ry - camy) * (ry - camy) + (rz - camz) * (rz - camz);
		
		// Only draw the edges if it's close enough, OR if it's the Fix Hoop!
		if (rad === build[31] || distSq < (MAX_OUTLINE_DISTANCE * MAX_OUTLINE_DISTANCE)) {
			
			gl.disable(gl.BLEND);
			gl.useProgram(programInfo[0].program); 
			gl.bindBuffer(gl.ARRAY_BUFFER, rad.vbuf);
			gl.vertexAttribPointer(programInfo[0].attribLocations.vertexPosition, 3, gl.FLOAT, false, 0, 0);
			gl.enableVertexAttribArray(programInfo[0].attribLocations.vertexPosition);
			
			if (programInfo[0].attribLocations.vertexNormal !== undefined && programInfo[0].attribLocations.vertexNormal !== -1) {
				gl.bindBuffer(gl.ARRAY_BUFFER, rad.nbuf);
				gl.vertexAttribPointer(programInfo[0].attribLocations.vertexNormal, 3, gl.FLOAT, false, 0, 0);
				gl.enableVertexAttribArray(programInfo[0].attribLocations.vertexNormal);
			}
			
			gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, rad.edgebuf);
			gl.bindBuffer(gl.ARRAY_BUFFER, rad.edgeColorBuf);
			gl.vertexAttribPointer(programInfo[0].attribLocations.vertexColor, 4, gl.FLOAT, false, 0, 0);
			gl.enableVertexAttribArray(programInfo[0].attribLocations.vertexColor);
			
			gl.uniformMatrix4fv(programInfo[0].uniformLocations.projectionMatrix, false, cmat);
			gl.uniformMatrix4fv(programInfo[0].uniformLocations.modelViewMatrix, false, mvMat); 
			
			if (programInfo[0].uniformLocations.normalMatrix) gl.uniformMatrix4fv(programInfo[0].uniformLocations.normalMatrix, false, normalMatrix);
			if (programInfo[0].uniformLocations.uLastCheckRemaining) gl.uniform1f(programInfo[0].uniformLocations.uLastCheckRemaining, lastCPActive ? 1.0 : 0.0);
			if (programInfo[0].uniformLocations.uTime) gl.uniform1f(programInfo[0].uniformLocations.uTime, chkflk);
			if (programInfo[0].uniformLocations.uAutoFlip) gl.uniform1f(programInfo[0].uniformLocations.uAutoFlip, rad.isCheckpoint ? 1.0 : 0.0);
			if (programInfo[0].uniformLocations.uDisableFog !== undefined) gl.uniform1f(programInfo[0].uniformLocations.uDisableFog, rad.disableFog ? 1.0 : 0.0);
			if (programInfo[0].uniformLocations.uUsesSpecialLighting) gl.uniform1f(programInfo[0].uniformLocations.uUsesSpecialLighting, rad.usesSpecialLighting ? 0.0 : 1.0);
			if (programInfo[0].uniformLocations.uStrictShader) gl.uniform1f(programInfo[0].uniformLocations.uStrictShader, rad.strictShader ? 1.0 : 0.0);
			if (programInfo[0].uniformLocations.applySnapFilter) gl.uniform1f(programInfo[0].uniformLocations.applySnapFilter, stageLightsOn ? 0.0 : 1.0);
			if (programInfo[0].uniformLocations.uBraking) gl.uniform1f(programInfo[0].uniformLocations.uBraking, rad.isBraking ? 1.0 : 0.0);
			if (programInfo[0].uniformLocations.uForceRedBrakes) {
				gl.uniform1f(programInfo[0].uniformLocations.uForceRedBrakes, forceRedBrakeLights ? 1.0 : 0.0);
			}
			// --- PASS THE UNLIT FLAG TO THE OUTLINES ---
			if (programInfo[0].uniformLocations.uUnlit) {
				var isUnlit = (rad.ownshade || forceUnlit) ? 1.0 : 0.0;
				gl.uniform1f(programInfo[0].uniformLocations.uUnlit, isUnlit);
			}
			
			// --- MISSING LINK: BIND THE SHADOW MAPS FOR PROGRAM 0 ---
			// Because Program 0 activates at the bottom of the function, it needs its own explicit bindings!
			if (programInfo[0].uniformLocations.uEnableShadows) {
				gl.uniform1f(programInfo[0].uniformLocations.uEnableShadows, shadowsActive ? 1.0 : 0.0);
			}
			if (shadowsActive) {
				if (programInfo[0].uniformLocations.uLightSpaceMatrixNear) gl.uniformMatrix4fv(programInfo[0].uniformLocations.uLightSpaceMatrixNear, false, window.uLightSpaceMatrixNear);
				if (programInfo[0].uniformLocations.uLightSpaceMatrixFar) gl.uniformMatrix4fv(programInfo[0].uniformLocations.uLightSpaceMatrixFar, false, window.uLightSpaceMatrixFar);
				if (programInfo[0].uniformLocations.uCamPos) gl.uniform3f(programInfo[0].uniformLocations.uCamPos, camx, camy, camz);
				if (programInfo[0].uniformLocations.uShadowDarkness) gl.uniform1f(programInfo[0].uniformLocations.uShadowDarkness, window.shadowDarkness);
				if (programInfo[0].uniformLocations.uShadowTexelNear) gl.uniform1f(programInfo[0].uniformLocations.uShadowTexelNear, texelDepthNear);
				if (programInfo[0].uniformLocations.uShadowTexelFar) gl.uniform1f(programInfo[0].uniformLocations.uShadowTexelFar, texelDepthFar);
				
				gl.activeTexture(gl.TEXTURE1);
				gl.bindTexture(gl.TEXTURE_2D, window.shadowMapNear);
				if (programInfo[0].uniformLocations.uShadowMapNear) gl.uniform1i(programInfo[0].uniformLocations.uShadowMapNear, 1);
				
				gl.activeTexture(gl.TEXTURE2);
				gl.bindTexture(gl.TEXTURE_2D, window.shadowMapFar);
				if (programInfo[0].uniformLocations.uShadowMapFar) gl.uniform1i(programInfo[0].uniformLocations.uShadowMapFar, 2);
			}
			// --------------------------------------------------------
			
			// --- PERFECT NATIVE BRESENHAM LINES ---
			// Remove the offset to guarantee a flawless 1-pixel-thick line 
			// without any 2-1-2-1 clustered overlaps!
			var loc = programInfo[0].uniformLocations.uLineOffset;
			if (loc) {
				gl.uniform2f(loc, 0.0, 0.0); 
			}
			
			// 1. Draw the native WebGL lines 
			gl.drawElements(gl.LINES, rad.edgeCount, gl.UNSIGNED_SHORT, 0);
			
			// 2. PLUG THE OPENGL HOLES!
			// Because WebGL intentionally drops the final pixel of every line segment, 
			// the corners are left blank. We draw the exact same buffer as 1-pixel POINTS
			// to instantly plug all the transparent holes, creating a perfectly continuous line!
			//gl.drawElements(gl.POINTS, rad.edgeCount, gl.UNSIGNED_SHORT, 0);
			//if (window.useRaycastShadows && window.shadowMapNear && window.shadowMapFar) {
				//if (programInfo[0].uniformLocations.uLightSpaceMatrixNear) gl.uniformMatrix4fv(programInfo[0].uniformLocations.uLightSpaceMatrixNear, false, window.uLightSpaceMatrixNear);
				//if (programInfo[0].uniformLocations.uLightSpaceMatrixFar) gl.uniformMatrix4fv(programInfo[0].uniformLocations.uLightSpaceMatrixFar, false, window.uLightSpaceMatrixFar);
				//if (programInfo[0].uniformLocations.uCamPos) gl.uniform3f(programInfo[0].uniformLocations.uCamPos, camx, camy, camz);
				//if (programInfo[0].uniformLocations.uShadowDarkness) gl.uniform1f(programInfo[0].uniformLocations.uShadowDarkness, window.shadowDarkness);
				//if (programInfo[0].uniformLocations.uShadowTexelNear) gl.uniform1f(programInfo[0].uniformLocations.uShadowTexelNear, texelDepthNear);
				//if (programInfo[0].uniformLocations.uShadowTexelFar) gl.uniform1f(programInfo[0].uniformLocations.uShadowTexelFar, texelDepthFar);
				
				//gl.activeTexture(gl.TEXTURE1);
				//gl.bindTexture(gl.TEXTURE_2D, window.shadowMapNear);
				//if (programInfo[0].uniformLocations.uShadowMapNear) gl.uniform1i(programInfo[0].uniformLocations.uShadowMapNear, 1);
				
				//gl.activeTexture(gl.TEXTURE2);
				//gl.bindTexture(gl.TEXTURE_2D, window.shadowMapFar);
				//if (programInfo[0].uniformLocations.uShadowMapFar) gl.uniform1i(programInfo[0].uniformLocations.uShadowMapFar, 2);
			//}
		}
	}

	// We MUST attach the temp mvMat to the object temporarily so drawDebugCollisions can read it!
	rad.col_mvMat = mvMat; 
}




var shadersCompiled = false;
function setworld(snapArr, fogcArr, ldx, ldy, ldz, fogD) {
	if (!shadersCompiled) {
		var vsSource = [];
		var fsSource = [];

		// Custom Outlines Shader (Program 0)
		// Custom Outlines Shader (Program 0)
		vsSource[0] = `
			attribute vec4 aVertexPosition; 
			attribute vec4 aVertexColor; 
			attribute vec3 aVertexNormal; 
			
			uniform mat4 uModelViewMatrix; 
			uniform mat4 uProjectionMatrix; 
			uniform mat4 uNormalMatrix; 
			
			uniform float uLastCheckRemaining; 
			uniform float uTime; 
			uniform float uAutoFlip; 
			uniform vec3 uSnap;
			uniform float uUsesSpecialLighting;
			uniform float uStrictShader; 
			uniform vec3 uDirLightVec; 
			
			uniform float applySnapFilter; 
			uniform float uBraking; 
			uniform float uForceRedBrakes; 
			
			uniform vec2 uLineOffset; 
			uniform float uUnlit;
			
			// --- CASCADED SHADOW MAP VARIABLES ---
			uniform mat4 uLightSpaceMatrixNear;
			uniform mat4 uLightSpaceMatrixFar;
			uniform vec3 uCamPos;
			varying vec4 vFragPosLightSpaceNear;
			varying vec4 vFragPosLightSpaceFar;
			varying float vNdotL;
			// -------------------------------------

			varying lowp vec4 vColor; 
			varying vec3 v_posf; 
			varying float vIgnoreShadow;
			
			void main(void) { 
				vec4 localPos = aVertexPosition;
				vec3 localNorm = aVertexNormal;
				if (uAutoFlip > 0.5) {
					vec3 objPosWorldRel = -(uModelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
					vec3 objZWorld = -(uModelViewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz;
					if (dot(objZWorld, -objPosWorldRel) > 0.0) {
						localPos.x = -localPos.x; localPos.z = -localPos.z;
						localNorm.x = -localNorm.x; localNorm.z = -localNorm.z;
					}
				}
				
				vec4 viewPos = uModelViewMatrix * localPos;
				v_posf = viewPos.xyz; 
				
				// --- SHADOW MAP COORD CALCULATION (EXACT WORLD POS, NO OFFSET) ---
				vec3 worldPos = v_posf + uCamPos;
				vFragPosLightSpaceNear = uLightSpaceMatrixNear * vec4(worldPos, 1.0);
				vFragPosLightSpaceFar  = uLightSpaceMatrixFar  * vec4(worldPos, 1.0);
				// ------------------------------------
				
				float normalLength = length(localNorm);
				bool isDecal = (normalLength > 1.5);
				bool isHeadlight = (normalLength > 2.5 && normalLength < 3.5);
				bool isBrakeLight = (normalLength > 3.5 && normalLength < 4.5);
				bool isGr13 = (normalLength > 12.5 && normalLength < 13.5);
				bool isGr18 = (normalLength > 17.5 && normalLength < 18.5);
				bool isLight = isHeadlight || isBrakeLight;
				
				gl_Position = uProjectionMatrix * viewPos;
				float nudgeDist = isDecal ? 0.12 : 0.12;
				gl_Position.z -= (nudgeDist);
				
				gl_Position.xy += uLineOffset * gl_Position.w;
				gl_PointSize = 1.0;
				
				if (isGr13 && uLastCheckRemaining < 0.5) gl_Position = vec4(0.0, 0.0, 0.0, 0.0);
				
				vec3 rawNormal = (normalLength > 0.001) ? (localNorm / normalLength) : vec3(0.0, 1.0, 0.0);
				vec3 transformedNormal = normalize((uNormalMatrix * vec4(rawNormal, 0.0)).xyz); 
				if (uStrictShader < 0.5 && length(v_posf) > 0.001) {
					if (dot(transformedNormal, normalize(v_posf)) > 0.0) {
						transformedNormal = -transformedNormal;
					}
				}
				vNdotL = dot(transformedNormal, normalize(uDirLightVec));
				
				float minLight = (uUsesSpecialLighting > 0.5) ? 0.60 : 0.45;
				float maxLight = (uUsesSpecialLighting > 0.5) ? 1.00 : 0.90;
				float curve = smoothstep(0.52, 1.0, transformedNormal.y); 
				float f1 = mix(minLight, maxLight, curve);
				
				vec3 finalColor = aVertexColor.rgb;
				
				if (isBrakeLight && uForceRedBrakes > 0.5) {
					if (applySnapFilter < 0.5 || uBraking > 0.5) {
						finalColor = vec3(0.60, 0.0, 0.0); 
					}
				}
				
				float lightIntensity = 0.0;
				bool activeLight = false;
				float ignoreShadow = 0.0;
				
				if (isHeadlight) {
					lightIntensity = 1.0 - applySnapFilter;
					activeLight = (lightIntensity > 0.0);
				} else if (isBrakeLight) {
					float stageLightsOn = 1.0 - applySnapFilter;
					lightIntensity = mix(stageLightsOn * 0.50, 1.0, uBraking);
					activeLight = (lightIntensity > 0.0);
				}
				
				if (activeLight) {
					f1 = 1.0;
					finalColor = finalColor * lightIntensity;
					ignoreShadow = 1.0;
				} else if (uUnlit < 0.5) {
					float factor = isLight ? applySnapFilter : 1.0;
					finalColor = clamp(finalColor + finalColor * (uSnap * factor), 0.0, 1.0);
				}
				
				if (uUnlit > 0.5) {
					f1 = 1.0;
				}
				
				vColor = vec4(finalColor * f1, aVertexColor.a);
				
				if (isGr18) {
					float flicker = mod(floor(uTime * 5.0), 4.0);
					vec3 glowColor = vec3(0.0, 0.5, 1.0);
					if (flicker == 1.0) glowColor = vec3(0.2, 0.9, 1.0);
					else if (flicker == 2.0) glowColor = vec3(0.0, 0.2, 0.8);
					else if (flicker == 3.0) glowColor = vec3(0.8, 0.9, 1.0);
					vColor = vec4(glowColor, 1.0);
					ignoreShadow = 1.0;
				}
				vIgnoreShadow = ignoreShadow;
			}`;
		
		fsSource[0] = `
			#ifdef GL_FRAGMENT_PRECISION_HIGH
			precision highp float;
			#else
			precision mediump float;
			#endif
			varying vec3 v_posf; varying lowp vec4 vColor; 
			uniform float uDisableFog; uniform vec4 u_fogColor; uniform float u_fogNear; uniform float u_fogFar;
			uniform float uShadowDarkness;
			
			// --- CASCADED SHADOW MAP VARIABLES ---
			uniform sampler2D uShadowMapNear;
			uniform sampler2D uShadowMapFar;
			uniform float uShadowTexelNear;
			uniform float uShadowTexelFar;
			varying vec4 vFragPosLightSpaceNear;
			varying vec4 vFragPosLightSpaceFar;
			varying float vNdotL;
			varying float vIgnoreShadow;
			uniform float uEnableShadows;

			void main(void) { 
				float abx=abs(v_posf.x); float aby=abs(v_posf.y); float abz=abs(v_posf.z); 
				float fct=(abs(abx-abz)/(abx+abz)); float mav=((abx+abz)/(2.0-fct)); 
				float fogDistance=((mav+(mav*(1.0-fct)*0.414))+(aby*0.5)); 
				float fogAmount = smoothstep(u_fogNear, u_fogFar, fogDistance) * (1.0 - uDisableFog); 
				
				float shadow = 0.0;
				if (uEnableShadows > 0.5) {
				if (vNdotL < -0.10) {
					shadow = 1.0;
				} else if (vNdotL > 0.10) {
					float cosTheta = clamp(vNdotL, 0.10, 1.0);
					float tanTheta = sqrt(max(0.0, 1.0 - cosTheta * cosTheta)) / cosTheta;

					vec3 projNear = vFragPosLightSpaceNear.xyz / vFragPosLightSpaceNear.w;
					projNear = projNear * 0.5 + 0.5; 
					
					if (projNear.z >= 0.0 && projNear.z <= 1.0 && projNear.x >= 0.05 && projNear.x <= 0.95 && projNear.y >= 0.05 && projNear.y <= 0.95) {
						float closestDepth = texture2D(uShadowMapNear, projNear.xy).r;
						float biasNear = uShadowTexelNear * (0.25 + 1.20 * tanTheta);
						if (projNear.z - biasNear > closestDepth) shadow = 1.0; 
					} else {
						vec3 projFar = vFragPosLightSpaceFar.xyz / vFragPosLightSpaceFar.w;
						projFar = projFar * 0.5 + 0.5; 
						if (projFar.z >= 0.0 && projFar.z <= 1.0 && projFar.x >= 0.0 && projFar.x <= 1.0 && projFar.y >= 0.0 && projFar.y <= 1.0) {
							float closestDepth = texture2D(uShadowMapFar, projFar.xy).r;
							float biasFar = uShadowTexelFar * (0.25 + 1.20 * tanTheta);
							if (projFar.z - biasFar > closestDepth) shadow = 1.0; 
						}
					}
				}
				}
				
				vec4 finalOutput = mix(vColor, u_fogColor, fogAmount);
				if (shadow > 0.5 && vIgnoreShadow < 0.5) finalOutput.rgb *= uShadowDarkness;
				gl_FragColor = finalOutput;
			}`;

		vsSource[1] = `
			attribute vec4 aVertexPosition; attribute vec3 aVertexNormal; attribute vec2 aTextureCoord; 
			uniform mat4 uNormalMatrix; uniform mat4 uModelViewMatrix; uniform mat4 uProjectionMatrix; 
			uniform vec3 uAmbientLight; uniform vec3 uDirLightColor; uniform vec3 uDirLightVec; 
			
			// --- CASCADED SHADOW MAP VARIABLES ---
			uniform vec3 uCamPos;
			uniform mat4 uLightSpaceMatrixNear;
			uniform mat4 uLightSpaceMatrixFar;
			varying vec4 vFragPosLightSpaceNear;
			varying vec4 vFragPosLightSpaceFar;
			varying float vNdotL;
			// -------------------------------------

			varying highp vec2 vTextureCoord; varying highp vec3 vLighting; varying vec3 v_posf; 
			void main(void) { 
				gl_Position = uProjectionMatrix * uModelViewMatrix * aVertexPosition; 
				vTextureCoord = aTextureCoord; 
				highp vec3 transformedNormal = normalize((uNormalMatrix * vec4(aVertexNormal, 0.0)).xyz); 
				highp vec3 lightDir = normalize(uDirLightVec);
				highp float directional = max(dot(transformedNormal, lightDir), 0.0); 
				vLighting = uAmbientLight + (uDirLightColor * directional); 
				vNdotL = dot(transformedNormal, lightDir);
				v_posf = (uModelViewMatrix * aVertexPosition).xyz; 
				
				vec3 worldPos = v_posf + uCamPos;
				vFragPosLightSpaceNear = uLightSpaceMatrixNear * vec4(worldPos, 1.0);
				vFragPosLightSpaceFar  = uLightSpaceMatrixFar  * vec4(worldPos, 1.0);
			}`;
			
		fsSource[1] = `
			#ifdef GL_FRAGMENT_PRECISION_HIGH
			precision highp float;
			#else
			precision mediump float;
			#endif
			varying highp vec2 vTextureCoord; varying highp vec3 vLighting; varying vec3 v_posf; 
			uniform sampler2D uSampler; uniform vec4 u_fogColor; uniform float u_fogNear; uniform float u_fogFar; 
			
			uniform sampler2D uShadowMapNear;
			uniform sampler2D uShadowMapFar;
			uniform float uShadowTexelNear;
			uniform float uShadowTexelFar;
			varying vec4 vFragPosLightSpaceNear;
			varying vec4 vFragPosLightSpaceFar;
			varying float vNdotL;
			uniform float uShadowDarkness;
			uniform float uEnableShadows;

			void main(void) { 
				highp vec4 texelColor = texture2D(uSampler, vTextureCoord); 
				float abx=abs(v_posf.x); float aby=abs(v_posf.y); float abz=abs(v_posf.z); 
				float fct=(abs(abx-abz)/(abx+abz)); float mav=((abx+abz)/(2.0-fct)); 
				float fogDistance=((mav+(mav*(1.0-fct)*0.414))+(aby*0.5)); 
				float fogAmount = smoothstep(u_fogNear, u_fogFar, fogDistance); 
				
				// --- RAYCAST SHADOW CHECK ---
				float shadow = 0.0;
				if (uEnableShadows > 0.5) {
				if (vNdotL < -0.10) {
					shadow = 1.0;
				} else if (vNdotL > 0.10) {
					float cosTheta = clamp(vNdotL, 0.10, 1.0);
					float tanTheta = sqrt(max(0.0, 1.0 - cosTheta * cosTheta)) / cosTheta;

					vec3 projNear = vFragPosLightSpaceNear.xyz / vFragPosLightSpaceNear.w;
					projNear = projNear * 0.5 + 0.5; 
					
					if (projNear.z >= 0.0 && projNear.z <= 1.0 && projNear.x >= 0.05 && projNear.x <= 0.95 && projNear.y >= 0.05 && projNear.y <= 0.95) {
						float closestDepth = texture2D(uShadowMapNear, projNear.xy).r;
						float biasNear = uShadowTexelNear * (0.25 + 1.20 * tanTheta);
						if (projNear.z - biasNear > closestDepth) shadow = 1.0; 
					} else {
						vec3 projFar = vFragPosLightSpaceFar.xyz / vFragPosLightSpaceFar.w;
						projFar = projFar * 0.5 + 0.5; 
						if (projFar.z >= 0.0 && projFar.z <= 1.0 && projFar.x >= 0.0 && projFar.x <= 1.0 && projFar.y >= 0.0 && projFar.y <= 1.0) {
							float closestDepth = texture2D(uShadowMapFar, projFar.xy).r;
							float biasFar = uShadowTexelFar * (0.25 + 1.20 * tanTheta);
							if (projFar.z - biasFar > closestDepth) shadow = 1.0; 
						}
					}
				}
				}
				
				highp vec4 color=vec4(texelColor.rgb * vLighting, texelColor.a); 
				vec4 finalOutput = mix(color, u_fogColor, fogAmount); 
				if (shadow > 0.5) finalOutput.rgb *= uShadowDarkness; 
				gl_FragColor = finalOutput;
			}`;
		vsSource[2] = `
			attribute vec4 aVertexPosition; attribute vec2 aTextureCoord; 
			uniform mat4 uModelViewMatrix; uniform mat4 uProjectionMatrix; uniform vec3 uAmbientLight; 
			
			// --- CASCADED SHADOW MAP VARIABLES ---
			uniform vec3 uCamPos;
			uniform mat4 uLightSpaceMatrixNear;
			uniform mat4 uLightSpaceMatrixFar;
			varying vec4 vFragPosLightSpaceNear;
			varying vec4 vFragPosLightSpaceFar;
			varying float vNdotL;
			// -------------------------------------

			varying highp vec2 vTextureCoord; varying highp vec3 vLighting; varying vec3 v_posf;
			void main(void) { 
				gl_Position = uProjectionMatrix * uModelViewMatrix * aVertexPosition; 
				vTextureCoord = aTextureCoord; 
				vLighting = uAmbientLight; 
				vNdotL = 1.0;
				v_posf = (uModelViewMatrix * aVertexPosition).xyz; 
				
				vec3 worldPos = v_posf + uCamPos;
				
				vFragPosLightSpaceNear = uLightSpaceMatrixNear * vec4(worldPos, 1.0);
				vFragPosLightSpaceFar  = uLightSpaceMatrixFar  * vec4(worldPos, 1.0);
			}`;
		fsSource[2] = fsSource[1];
		vsSource[3] = vsSource[2];
		fsSource[3] = fsSource[1];
		vsSource[4] = vsSource[2];
		fsSource[4] = fsSource[1];

		// Custom Flat Shading Shader (Program 5)
		vsSource[5] = `
			attribute vec4 aVertexPosition; 
			attribute vec4 aVertexColor; 
			attribute vec3 aVertexNormal; 
			
			uniform mat4 uModelViewMatrix; 
			uniform mat4 uProjectionMatrix; 
			uniform mat4 uNormalMatrix; 
			uniform float applySnapFilter; 
			uniform float uBraking; 
			uniform float uForceRedBrakes;
			uniform float uLastCheckRemaining; 
			uniform float uUnlit;
			uniform float uAutoFlip; 
			uniform float uTime;
			
			uniform vec3 uSnap;
			uniform float uEnvBlendMode;
			uniform float uUsesSpecialLighting;
			uniform float uStrictShader;
			uniform vec3 uDirLightVec;
			
			uniform vec3 uSkyColor;
			uniform vec3 uFogColor;
			uniform vec3 uGroundColor;
			uniform vec3 uPolysColor;
			uniform vec3 uCloudColor;
			
			// --- SHADOW MAP VARIABLES ---
			uniform vec3 uCamPos;
			uniform mat4 uLightSpaceMatrixNear;
			uniform mat4 uLightSpaceMatrixFar;
			varying vec4 vFragPosLightSpaceNear;
			varying vec4 vFragPosLightSpaceFar;
			varying float vNdotL;
			// ----------------------------

			varying lowp vec4 vColor; 
			varying vec3 v_posf; 
			varying float vIgnoreShadow;
			
			void main(void) { 
				vec4 localPos = aVertexPosition;
				vec3 localNorm = aVertexNormal;

				if (uAutoFlip > 0.5) {
					vec3 objPosWorldRel = -(uModelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
					vec3 objZWorld = -(uModelViewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz;
					if (dot(objZWorld, -objPosWorldRel) > 0.0) {
						localPos.x = -localPos.x; localPos.z = -localPos.z;
						localNorm.x = -localNorm.x; localNorm.z = -localNorm.z;
					}
				}

				vec4 viewPos = uModelViewMatrix * localPos;
				v_posf = viewPos.xyz; 
				
				float normalLength = length(localNorm);
				bool isDecal = (normalLength > 1.5);
				bool isHeadlight = (normalLength > 2.5 && normalLength < 3.5);
				bool isBrakeLight = (normalLength > 3.5 && normalLength < 4.5);
				bool isGr13 = (normalLength > 12.5 && normalLength < 13.5);
				bool isGr18 = (normalLength > 17.5 && normalLength < 18.5);
				bool isLight = isHeadlight || isBrakeLight;
				
				vec3 rawNormal = (normalLength > 0.001) ? (localNorm / normalLength) : vec3(0.0, 1.0, 0.0);
				vec3 transformedNormal = normalize((uNormalMatrix * vec4(rawNormal, 0.0)).xyz); 
				if (uStrictShader < 0.5 && length(v_posf) > 0.001 && dot(transformedNormal, normalize(v_posf)) > 0.0) {
					transformedNormal = -transformedNormal;
				}
				vNdotL = dot(transformedNormal, normalize(uDirLightVec));

				// --- SHADOW MAP COORD CALCULATION (EXACT WORLD POS, NO OFFSET) ---
				vec3 worldPos = v_posf + uCamPos;
				vFragPosLightSpaceNear = uLightSpaceMatrixNear * vec4(worldPos, 1.0);
				vFragPosLightSpaceFar  = uLightSpaceMatrixFar  * vec4(worldPos, 1.0);
				// -------------------------------------------------------

				gl_Position = uProjectionMatrix * viewPos; 
				
				if (isDecal) {
					gl_Position.z -= 0.082; 
				}
				
				if (isGr13 && uLastCheckRemaining < 0.5) gl_Position = vec4(0.0, 0.0, 0.0, 0.0);
				
				float minLight = (uUsesSpecialLighting > 0.5) ? 0.60 : 0.37;
				float maxLight = (uUsesSpecialLighting > 0.5) ? 1.00 : 0.88;
				float curve = smoothstep(0.52, 1.0, transformedNormal.y); 
				float f1 = mix(minLight, maxLight, curve);
				
				vec3 finalColor = aVertexColor.rgb;
				float finalAlpha = (uEnvBlendMode > 0.5 && uEnvBlendMode != 5.0) ? 1.0 : aVertexColor.a;
				
				if (uEnvBlendMode == 1.0) { 
					finalColor = (aVertexColor.rgb * uSkyColor) + (aVertexNormal.x * uFogColor) + (aVertexNormal.y * uGroundColor);
				} else if (uEnvBlendMode == 2.0) { 
					finalColor = aVertexColor.r * uPolysColor + aVertexColor.g * uGroundColor;
				} else if (uEnvBlendMode == 3.0) { 
					finalColor = aVertexColor.rgb * uCloudColor;
				} else if (uEnvBlendMode == 4.0) { 
					vec3 mountainRaw = aVertexColor.rgb * (1.0 + uSnap); 
					finalColor = mix(mountainRaw, uGroundColor, aVertexColor.a);
				}

				bool isGlass = (finalAlpha < 0.95);
				if (isGlass && uEnvBlendMode == 0.0) {
					finalColor = uSkyColor;
				}

				if (isBrakeLight && uForceRedBrakes > 0.5) {
					if (applySnapFilter < 0.5 || uBraking > 0.5) {
						finalColor = vec3(1.0, 0.0, 0.0); 
					}
				}

				float lightIntensity = 0.0;
				bool activeLight = false;
				float ignoreShadow = 0.0;
				
				if (isHeadlight) {
					lightIntensity = 1.0 - applySnapFilter;
					activeLight = (lightIntensity > 0.0);
				} else if (isBrakeLight) {
					float stageLightsOn = 1.0 - applySnapFilter;
					lightIntensity = mix(stageLightsOn * 0.50, 1.0, uBraking);
					activeLight = (lightIntensity > 0.0);
				}
				
				if (activeLight) {
					f1 = 1.0;
					finalColor = finalColor * lightIntensity;
					ignoreShadow = 1.0;
				} else if (uUnlit < 0.5 && uEnvBlendMode == 0.0) { 
					if (!isGlass) {
						float factor = isLight ? applySnapFilter : 1.0;
						finalColor = clamp(finalColor + finalColor * (uSnap * factor), 0.0, 1.0);
					}
				}

				if (uUnlit > 0.5) {
					f1 = 1.0;
				}
				vColor = vec4(finalColor * f1, finalAlpha); 
				vIgnoreShadow = ignoreShadow;
			}`;
		
		fsSource[5] = `
			#ifdef GL_FRAGMENT_PRECISION_HIGH
			precision highp float;
			#else
			precision mediump float;
			#endif
			varying vec3 v_posf; 
			varying lowp vec4 vColor; 
			
			uniform float uDisableFog; 
			uniform vec4 u_fogColor; 
			uniform float u_fogNear; 
			uniform float u_fogFar; 
			uniform float uEnvBlendMode;
			
			uniform sampler2D uShadowMapNear;
			uniform sampler2D uShadowMapFar;
			uniform float uShadowTexelNear;
			uniform float uShadowTexelFar;
			varying vec4 vFragPosLightSpaceNear;
			varying vec4 vFragPosLightSpaceFar;
			varying float vNdotL;
			uniform float uShadowDarkness;
			varying float vIgnoreShadow;
			uniform float uEnableShadows;

			void main(void) { 
				float abx=abs(v_posf.x); float aby=abs(v_posf.y); float abz=abs(v_posf.z); 
				float fct=(abs(abx-abz)/(abx+abz)); float mav=((abx+abz)/(2.0-fct)); 
				float fogDistance=((mav+(mav*(1.0-fct)*0.414))+(aby*0.5)); 
				float fogAmount = smoothstep(u_fogNear, u_fogFar, fogDistance); 
				if (uDisableFog > 0.5) fogAmount = 0.0; 
				
				// --- RAYCAST SHADOW CHECK ---
				bool receivesShadows = (uEnvBlendMode == 0.0 || uEnvBlendMode == 2.0);
				float shadow = 0.0;
				if (uEnableShadows > 0.5 && receivesShadows) {
				if (vNdotL < -0.10) {
					shadow = 1.0;
				} else if (vNdotL > 0.10) {
					// Sun-facing -> test shadow map with exact per-cascade slope-scaled bias
					float cosTheta = clamp(vNdotL, 0.10, 1.0);
					float tanTheta = sqrt(max(0.0, 1.0 - cosTheta * cosTheta)) / cosTheta;

					vec3 projNear = vFragPosLightSpaceNear.xyz / vFragPosLightSpaceNear.w;
					projNear = projNear * 0.5 + 0.5; 
					
					if (projNear.z >= 0.0 && projNear.z <= 1.0 && projNear.x >= 0.05 && projNear.x <= 0.95 && projNear.y >= 0.05 && projNear.y <= 0.95) {
						float closestDepth = texture2D(uShadowMapNear, projNear.xy).r;
						float biasNear = uShadowTexelNear * (0.25 + 1.20 * tanTheta);
						if (projNear.z - biasNear > closestDepth) shadow = 1.0; 
					} else {
						vec3 projFar = vFragPosLightSpaceFar.xyz / vFragPosLightSpaceFar.w;
						projFar = projFar * 0.5 + 0.5; 
						if (projFar.z >= 0.0 && projFar.z <= 1.0 && projFar.x >= 0.0 && projFar.x <= 1.0 && projFar.y >= 0.0 && projFar.y <= 1.0) {
							float closestDepth = texture2D(uShadowMapFar, projFar.xy).r;
							float biasFar = uShadowTexelFar * (0.25 + 1.20 * tanTheta);
							if (projFar.z - biasFar > closestDepth) shadow = 1.0; 
						}
					}
				}
				}
				
				vec4 finalOutput = mix(vColor, u_fogColor, fogAmount);
				if (shadow > 0.5 && vIgnoreShadow < 0.5) {
					finalOutput.rgb *= uShadowDarkness;
				}
				gl_FragColor = finalOutput;
			}`;

		vsSource[6] = `attribute vec4 aVertexPosition; attribute vec4 aVertexColor; attribute vec3 aVertexNormal; uniform mat4 uModelViewMatrix; uniform mat4 uProjectionMatrix; uniform vec3 uCamPos; uniform vec3 uCarPos; varying lowp vec4 vColor; void main(void) { gl_Position = uProjectionMatrix * uModelViewMatrix * aVertexPosition; vec3 worldPos = (uModelViewMatrix * aVertexPosition).xyz + uCamPos; vec3 worldNormal = (uModelViewMatrix * vec4(aVertexNormal, 0.0)).xyz; vec3 toCar = uCarPos - worldPos; float d = dot(worldNormal, toCar); gl_Position.z -= 0.0001 * gl_Position.w; if (d < 0.0) { gl_Position = vec4(0.0, 0.0, 0.0, 0.0); } vColor = aVertexColor; }`;
		fsSource[6] = `precision mediump float; varying lowp vec4 vColor; void main(void) { gl_FragColor = vColor; }`;
		// --- PROGRAM 7: 2D SCROLLING BACKGROUND ---
		vsSource[7] = `
			attribute vec2 aVertexPosition;
			uniform float uScrollX;
			varying vec2 vTexCoord;
			void main(void) {
				gl_Position = vec4(aVertexPosition, 0.99, 1.0); 
				// Removed fract() from here so the raw coordinates flow continuously!
				vTexCoord = vec2((aVertexPosition.x + 1.0) / 2.0 + uScrollX, (1.0 - aVertexPosition.y) / 2.0);
			}`;
		
		fsSource[7] = `
			precision mediump float;
			varying vec2 vTexCoord;
			uniform sampler2D uSampler;
			uniform vec3 uSkyColor;
			uniform vec3 uSnap;
			uniform vec3 uCustomTint;
			void main(void) {
				// FIX: Moved fract() here! The GPU now evaluates the wrap on every single pixel!
				vec2 loopedUV = vec2(fract(vTexCoord.x), vTexCoord.y);
				vec4 texColor = texture2D(uSampler, loopedUV);
				
				vec3 envFilter = clamp(uSkyColor + (uSkyColor * uSnap), 0.0, 1.0);
				gl_FragColor = vec4(texColor.rgb * envFilter * uCustomTint, texColor.a);
			}`;
			
			// --- PROGRAM 8: SUN SHADOW BAKER ---
		// This is extremely fast because it processes ZERO colors or textures!
		// --- PROGRAM 8: SUN SHADOW BAKER ---
		vsSource[8] = `
			attribute vec4 aVertexPosition;
			attribute vec3 aVertexNormal;
			uniform mat4 uModelViewMatrix;
			uniform mat4 uProjectionMatrix;
			uniform float uLastCheckRemaining;
			
			void main(void) {
				gl_Position = uProjectionMatrix * uModelViewMatrix * aVertexPosition;
				
				// --- FINISH TEXT SHADOW CULLING ---
				float normalLength = length(aVertexNormal);
				bool isGr13 = (normalLength > 12.5 && normalLength < 13.5);
				if (isGr13 && uLastCheckRemaining < 0.5) {
					gl_Position = vec4(0.0, 0.0, 0.0, 0.0);
				}
				// ----------------------------------
			}`;
		
		fsSource[8] = `
			precision mediump float;
			void main(void) {
				// The GPU writes to the Depth Texture automatically!
				gl_FragColor = vec4(1.0);
			}`;

		for (var i = 0; i < 9; i++) {
			var shaderProg = initShaderProgram(gl, vsSource[i], fsSource[i]);
			programInfo[i] = {
				program: shaderProg,
				attribLocations: {
					vertexPosition: gl.getAttribLocation(shaderProg, 'aVertexPosition'),
					vertexColor: gl.getAttribLocation(shaderProg, 'aVertexColor'),
					vertexNormal: gl.getAttribLocation(shaderProg, 'aVertexNormal'),
					textureCoord: gl.getAttribLocation(shaderProg, 'aTextureCoord')
				},
				uniformLocations: {
					// Mapped without the "u" prefix so original drawrad3D code finds them perfectly!
					projectionMatrix: gl.getUniformLocation(shaderProg, 'uProjectionMatrix'),
					modelViewMatrix: gl.getUniformLocation(shaderProg, 'uModelViewMatrix'),
					normalMatrix: gl.getUniformLocation(shaderProg, 'uNormalMatrix'),
					uSampler: gl.getUniformLocation(shaderProg, 'uSampler'),
					applySnapFilter: gl.getUniformLocation(shaderProg, 'applySnapFilter'),
					uBraking: gl.getUniformLocation(shaderProg, 'uBraking'),
					uTime: gl.getUniformLocation(shaderProg, 'uTime'),
					uLastCheckRemaining: gl.getUniformLocation(shaderProg, 'uLastCheckRemaining'),
					uUnlit: gl.getUniformLocation(shaderProg, 'uUnlit'),
					uAutoFlip: gl.getUniformLocation(shaderProg, 'uAutoFlip'),
					uDisableFog: gl.getUniformLocation(shaderProg, 'uDisableFog'),
					uSnap: gl.getUniformLocation(shaderProg, 'uSnap'),
					uEnvBlendMode: gl.getUniformLocation(shaderProg, 'uEnvBlendMode'),
					uSkyColor: gl.getUniformLocation(shaderProg, 'uSkyColor'),
					uFogColor: gl.getUniformLocation(shaderProg, 'uFogColor'),
					uGroundColor: gl.getUniformLocation(shaderProg, 'uGroundColor'),
					uPolysColor: gl.getUniformLocation(shaderProg, 'uPolysColor'),
					uCloudColor: gl.getUniformLocation(shaderProg, 'uCloudColor'),
					u_fogColor: gl.getUniformLocation(shaderProg, 'u_fogColor'),
					u_fogNear: gl.getUniformLocation(shaderProg, 'u_fogNear'),
					u_fogFar: gl.getUniformLocation(shaderProg, 'u_fogFar'),
					uAmbientLight: gl.getUniformLocation(shaderProg, 'uAmbientLight'),
					uDirLightColor: gl.getUniformLocation(shaderProg, 'uDirLightColor'),
					uDirLightVec: gl.getUniformLocation(shaderProg, 'uDirLightVec'),
					uCamPos: gl.getUniformLocation(shaderProg, 'uCamPos'),
					uCarPos: gl.getUniformLocation(shaderProg, 'uCarPos'),
					uUsesSpecialLighting: gl.getUniformLocation(shaderProg, 'uUsesSpecialLighting'),
					uStrictShader: gl.getUniformLocation(shaderProg, 'uStrictShader'),
					uLineOffset: gl.getUniformLocation(shaderProg, 'uLineOffset'),
					uForceRedBrakes: gl.getUniformLocation(shaderProg, 'uForceRedBrakes'),
					uScrollX: gl.getUniformLocation(shaderProg, 'uScrollX'),
					uCustomTint: gl.getUniformLocation(shaderProg, 'uCustomTint'),
					uLightSpaceMatrix: gl.getUniformLocation(shaderProg, 'uLightSpaceMatrix'),
					uShadowMap: gl.getUniformLocation(shaderProg, 'uShadowMap'),
					uLightSpaceMatrixNear: gl.getUniformLocation(shaderProg, 'uLightSpaceMatrixNear'),
					uLightSpaceMatrixFar: gl.getUniformLocation(shaderProg, 'uLightSpaceMatrixFar'),
					uShadowMapNear: gl.getUniformLocation(shaderProg, 'uShadowMapNear'),
					uShadowMapFar: gl.getUniformLocation(shaderProg, 'uShadowMapFar'),
					uShadowTexelNear: gl.getUniformLocation(shaderProg, 'uShadowTexelNear'),
					uShadowTexelFar: gl.getUniformLocation(shaderProg, 'uShadowTexelFar'),
					uShadowDarkness: gl.getUniformLocation(shaderProg, 'uShadowDarkness'),
					uEnableShadows: gl.getUniformLocation(shaderProg, 'uEnableShadows')
				}
			};
		}
		shadersCompiled = true;
	}
	
	// Call our fast instantaneous color update!
	// Added safety fallback 'window.' declarations so it survives the Car Select Screen!
	window.changeStageColors(
		window.stageGroundColor || [150, 150, 150], 
		window.stagePolysColor || [115, 115, 115], 
		window.stageSky || [0, 0, 0], 
		fogcArr, 
		window.stageClouds || [255, 255, 255], 
		snapArr, [ldx, ldy, ldz], fogD
	);
}



// Extremely fast uniform updater for Instant/Granular Color Fading (0ms latency!)
window.changeStageColors = function(grndC, polysC, skyC, fogC, cloudC, snapArr, dirVec, fogD) {
	if (grndC) window.stageGroundColor = grndC;
	if (polysC) window.stagePolysColor = polysC;
	if (skyC) window.stageSky = skyC;
	if (fogC) window.stageFog = fogC;
	if (cloudC) window.stageClouds = cloudC;
	
	// SAFE SCOPING: Use the passed arrays, but NEVER overwrite the global game arrays!
	var currentSnap = snapArr || snap;
	var currentFogDist = fogD || fogdist;
	
	var ldx = dirVec ? dirVec[0] : lvx;
	var ldy = dirVec ? dirVec[1] : lvy;
	var ldz = dirVec ? dirVec[2] : lvz;
	lvx = ldx; lvy = ldy; lvz = ldz;

	var ambcol = [], defcol = [], owncol = [], litcol = [], fogcol = [];
	for (var i = 0; i < 3; i++) {
		ambcol[i] = (0.6 + (currentSnap[i] * 0.6));
		defcol[i] = (0.7 + (currentSnap[i] * 0.7));
		owncol[i] = (1.2 + (currentSnap[i] * 1.2));
		litcol[i] = (1.3 + (currentSnap[i] * 1.3));
		fogcol[i] = (window.stageFog[i] / 255);
		fogcol[i] = (fogcol[i] + (fogcol[i] * currentSnap[i]));
	}
	
	function applySnap(c) {
		if (!c) return [0,0,0];
		return [
			Math.max(0, Math.min(255, c[0] + c[0] * currentSnap[0])),
			Math.max(0, Math.min(255, c[1] + c[1] * currentSnap[1])),
			Math.max(0, Math.min(255, c[2] + c[2] * currentSnap[2]))
		];
	}
	
	var sSky = applySnap(window.stageSky);
	var sFog = applySnap(window.stageFog);
	var sGrnd = applySnap(window.stageGroundColor);
	var sPolys = applySnap(window.stagePolysColor);
	var sCloud = applySnap(window.stageClouds);
	
	var skyArr = [sSky[0]/255, sSky[1]/255, sSky[2]/255];
	var fogArr = [sFog[0]/255, sFog[1]/255, sFog[2]/255];
	var grndArr = [sGrnd[0]/255, sGrnd[1]/255, sGrnd[2]/255];
	var polysArr = [sPolys[0]/255, sPolys[1]/255, sPolys[2]/255];
	var cloudArr = [sCloud[0]/255, sCloud[1]/255, sCloud[2]/255];

	for (var i = 0; i <= 6; i++) {
		if (!programInfo[i]) continue;
		gl.useProgram(programInfo[i].program);
		var locs = programInfo[i].uniformLocations;
		
		if (locs.u_fogColor) gl.uniform4f(locs.u_fogColor, fogcol[0], fogcol[1], fogcol[2], 1.0);
		if (locs.u_fogNear) gl.uniform1f(locs.u_fogNear, 100.0);
		if (locs.u_fogFar) gl.uniform1f(locs.u_fogFar, currentFogDist);
		
		if (locs.uAmbientLight) {
			if (i==1) gl.uniform3fv(locs.uAmbientLight, ambcol);
			else if (i==2) gl.uniform3fv(locs.uAmbientLight, owncol);
			else if (i==3) gl.uniform3fv(locs.uAmbientLight, litcol);
			else if (i==4) gl.uniform3fv(locs.uAmbientLight, [1,1,1]);
		}
		if (locs.uDirLightColor) gl.uniform3fv(locs.uDirLightColor, defcol);
		if (locs.uDirLightVec) {
			var len = Math.sqrt(ldx*ldx + ldy*ldy + ldz*ldz);
			gl.uniform3f(locs.uDirLightVec, ldx/len, ldy/len, ldz/len);
		}
		
		// Pass the live variables directly to the GPU!
		if (locs.uSnap) gl.uniform3fv(locs.uSnap, currentSnap);
		if (locs.uSkyColor) gl.uniform3fv(locs.uSkyColor, skyArr);
		if (locs.uFogColor) gl.uniform3fv(locs.uFogColor, fogArr); 
		if (locs.uGroundColor) gl.uniform3fv(locs.uGroundColor, grndArr);
		if (locs.uPolysColor) gl.uniform3fv(locs.uPolysColor, polysArr);
		if (locs.uCloudColor) gl.uniform3fv(locs.uCloudColor, cloudArr);
		if (locs.uShadowDarkness) gl.uniform1f(locs.uShadowDarkness, window.shadowDarkness);
	}
	generateDynamicDust(sGrnd[0], sGrnd[1], sGrnd[2]);
};

function initShaderProgram(gl, vsSource, fsSource) {
	const vertexShader = loadShader(gl, gl.VERTEX_SHADER, vsSource);
	const fragmentShader = loadShader(gl, gl.FRAGMENT_SHADER, fsSource);
	const shaderProgram = gl.createProgram();
	gl.attachShader(shaderProgram, vertexShader);
	gl.attachShader(shaderProgram, fragmentShader);
	gl.linkProgram(shaderProgram);
	if (!gl.getProgramParameter(shaderProgram, gl.LINK_STATUS)) {
		alert('Unable to initialize the shader program: ' + gl.getProgramInfoLog(shaderProgram));
		return null;
	}
	return shaderProgram;
}
function loadShader(gl, type, source) {
	const shader = gl.createShader(type);
	gl.shaderSource(shader, source);
	gl.compileShader(shader);
	if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
		alert('An error occurred compiling the shaders: ' + gl.getShaderInfoLog(shader));
		gl.deleteShader(shader);
		return null;
	}
	return shader;
}
function isPowerOf2(value) {
	return ((value & (value - 1)) == 0);
}
function getonscreen(m, rad) {
	if (rad.mat == null) rad.mat = [];
	var x = rad.mat[12];
	var y = rad.mat[13];
	var z = rad.mat[14];
	var w = x * m[0 * 4 + 3] + y * m[1 * 4 + 3] + z * m[2 * 4 + 3] + m[3 * 4 + 3];
	var propoint = [((x * m[0 * 4 + 0] + y * m[1 * 4 + 0] + z * m[2 * 4 + 0] + m[3 * 4 + 0]) / w), ((x * m[0 * 4 + 1] + y * m[1 * 4 + 1] + z * m[2 * 4 + 1] + m[3 * 4 + 1]) / w), ((x * m[0 * 4 + 2] + y * m[1 * 4 + 2] + z * m[2 * 4 + 2] + m[3 * 4 + 2]) / w)];
	return [((propoint[0] * 0.5 + 0.5) * canw), ((propoint[1] * -0.5 + 0.5) * canh)];
}
function getxyzscreen(m, x, y, z) {
	x -= camx;
	y -= camy;
	z -= camz;
	var w = x * m[0 * 4 + 3] + y * m[1 * 4 + 3] + z * m[2 * 4 + 3] + m[3 * 4 + 3];
	var propoint = [((x * m[0 * 4 + 0] + y * m[1 * 4 + 0] + z * m[2 * 4 + 0] + m[3 * 4 + 0]) / w), ((x * m[0 * 4 + 1] + y * m[1 * 4 + 1] + z * m[2 * 4 + 1] + m[3 * 4 + 1]) / w), ((x * m[0 * 4 + 2] + y * m[1 * 4 + 2] + z * m[2 * 4 + 2] + m[3 * 4 + 2]) / w)];
	return [((propoint[0] * 0.5 + 0.5) * canw), ((propoint[1] * -0.5 + 0.5) * canh)];
}
var seed = 0;
function mrandom() {
	var rand = (Math.sin(seed * (Math.PI / 1800)) * 1000);
	seed++;
	if (seed >= 3600) {
		seed = 0;
	}
	rand = (rand - Math.floor(rand));
	return rand;
}
function py(x1, x2, z1, z2) {
	return Math.sqrt(((x1 - x2) * (x1 - x2)) + ((z1 - z2) * (z1 - z2)));
}
function pyd(x1, x2, y1, y2, z1, z2) {
	return Math.sqrt(((x1 - x2) * (x1 - x2)) + ((y1 - y2) * (y1 - y2)) + ((z1 - z2) * (z1 - z2)));
}
function strtsWith(line, sval) {
	return (line.substring(0, sval.length) == sval);
}
function getIntValue(func, strn, indx) {
	var ret = -1;
	try {
		var w = 0,
		c = 0,
		got = 0;
		var o = "",
		r = "";
		w = (func.length + 1);
		while ((w < strn.length) && (got != 2)) {
			o = "" + strn.charAt(w);
			if (o == "," || o == ")") {
				c++;
				if (got == 1 || c > indx) {
					got = 2;
				}
			} else {
				if (c == indx) {
					r += o;
					got = 1;
				}
			}
			w++;
		}
		if (r == "") {
			r = "-1";
		}
		ret = parseInt(r);
		var rrc = "" + ret;
		if (rrc == "NaN") {
			ret = -1;
		}
	} catch (err) {
		ret = -1;
	}
	return ret;
}
function getStringValue(func, strn, indx) {
	var ret = "";
	try {
		var w = 0,
		c = 0,
		got = 0;
		var o = "",
		r = "";
		w = (func.length + 1);
		while ((w < strn.length) && (got != 2)) {
			o = "" + strn.charAt(w);
			if (o == "," || o == ")") {
				c++;
				if (got == 1 || c > indx) {
					got = 2;
				}
			} else {
				if (c == indx) {
					r += o;
					got = 1;
				}
			}
			w++;
		}
		ret = r;
	} catch (err) {
		ret = "";
	}
	return ret;
}
function getFloatValue(func, strn, indx) {
	var ret = -1;
	try {
		var w = 0,
		c = 0,
		got = 0;
		var o = "",
		r = "";
		w = (func.length + 1);
		while ((w < strn.length) && (got != 2)) {
			o = "" + strn.charAt(w);
			if (o == "," || o == ")") {
				c++;
				if (got == 1 || c > indx) {
					got = 2;
				}
			} else {
				if (c == indx) {
					r += o;
					got = 1;
				}
			}
			w++;
		}
		if (r == "") {
			r = "-1";
		}
		ret = parseFloat(r);
		var rrc = "" + ret;
		if (rrc == "NaN") {
			ret = -1;
		}
	} catch (err) {
		ret = -1;
	}
	return ret;
}
function hslToRgb(h, s, l) {
	var r,
	g,
	b;
	if (s == 0) {
		r = g = b = l;
	} else {
		var hue2rgb = function hue2rgb(p, q, t) {
			if (t < 0)
				t += 1;
			if (t > 1)
				t -= 1;
			if (t < 1 / 6)
				return p + (q - p) * 6 * t;
			if (t < 1 / 2)
				return q;
			if (t < 2 / 3)
				return p + (q - p) * (2 / 3 - t) * 6;
			return p;
		};
		var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
		var p = 2 * l - q;
		r = hue2rgb(p, q, h + 1 / 3);
		g = hue2rgb(p, q, h);
		b = hue2rgb(p, q, h - 1 / 3);
	}
	return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}
function rgbToHsl(r, g, b) {
	r /= 255,
	g /= 255,
	b /= 255;
	var max = Math.max(r, g, b),
	min = Math.min(r, g, b);
	var h,
	s,
	l = (max + min) / 2;
	if (max == min) {
		h = s = 0;
	} else {
		var d = max - min;
		s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
		switch (max) {
		case r:
			h = (g - b) / d + (g < b ? 6 : 0);
			break;
		case g:
			h = (b - r) / d + 2;
			break;
		case b:
			h = (r - g) / d + 4;
			break;
		}
		h /= 6;
	}
	return [h, s, l];
}
var isphone = false;
if (navigator.userAgent.match(/Android/i) || navigator.userAgent.match(/BlackBerry/i) || navigator.userAgent.match(/iPhone|iPad|iPod/i) || navigator.userAgent.match(/Opera Mini/i) || navigator.userAgent.match(/IEMobile/i)) {
	isphone = true;
}
if ("ontouchstart" in document.documentElement) {
	isphone = true;
}
var isios = false;
if (navigator.userAgent.match(/iPhone|iPad|iPod/i)) {
	isios = true;
}
var rdres = 1;
if (screen.width <= 680) {
	rdres = 2;
}
var ground = newrad3D();
var grndimg = [];
var skydom = newrad3D();
var skyimg = [];
var haloimg = null;
var carobj = [];
var shad = [];
for (var i = 0; i < 19; i++) {
	carobj[i] = newrad3D();
	shad[i] = newrad3D();
}
var cartexture = [];
var tireimg = [];
var tiredisk = newrad3D();
var tire = newparticle();
var tirelow = newparticle();
var cptext = newparticle();
var fntext = newparticle();
var bgst = newparticle();
var build = [];
for (var i = 0; i < 66; i++) {
	build[i] = newrad3D();
}
var tgroup = [];
for (var i = 0; i < 20; i++) {
	tgroup[i] = texturegroup();
}
var fixdisk = newrad3D();
var elec = newrad3D();
var sprite = newrad3D();
var spritexture = [];
var explode = [];
for (var i = 0; i < 3; i++) {
	explode[i] = newrad3D();
}
var bg3D = newrad3D();
var rosize = null;
var contimg = [];
var btimg = [];
var muimg = [];
var lbar, rbar, lckd, rewd;
var mainbg, rider, logo;
var insano = [];
var inst = [];
var confeloaded = false;
var confe = [];
function loadconfe() {
	if (!confeloaded) {
		for (var i = 0; i < 29; i++) {
			confe[i] = new Image();
			confe[i].src = "data/interface" + rdres + "/conf/" + i + ".png";
		}
		confeloaded = true;
	}
}
var reqload = false;
var dataload = 0;
//var pokiready = false;
var datacnt = 3275;
if (isphone) {
	datacnt = 3243;
}
function loaddata() {
	if (gl) {
		drawloading();
		if (!reqload) {
			loadrad3D("data/3D/ground.r3d", ground);
			for (var i = 0; i < 3; i++) {
				grndimg[i] = new Image();
				grndimg[i].onload = function () {
					dataload += 17;
				};
				if (HDTextures) {
					grndimg[i].src = "data/3D/textures/ground" + (i + 1) + "_waifu2x_noise-1_scale_x4.0.png";
				} else {
					grndimg[i].src = "data/3D/textures/ground" + (i + 1) + ".png";
				}
			}
			loadrad3D("data/3D/skydom.r3d", skydom);
			for (var i = 0; i < 3; i++) {
				skyimg[i] = new Image();
				skyimg[i].onload = function () {
					dataload += 24;
				};
				if (HDTextures) {
					skyimg[i].src = "data/3D/textures/sky" + (i + 1) + "_waifu2x_noise-1_scale_x4.0.png";
				} else {
					skyimg[i].src = "data/3D/textures/sky" + (i + 1) + ".png";
				}
			}
			haloimg = new Image();
			haloimg.onload = function () {
				dataload += 5;
			};
			if (HDTextures) {
				haloimg.src = "data/3D/textures/halo_waifu2x_noise-1_scale_x4.0.png";
			} else {
				haloimg.src = "data/3D/textures/halo.png";
			}
			loadrad3D("data/3D/tiredisk.r3d", tiredisk);
			loadparticle("data/3D/tire.prt", tire);
			loadparticle("data/3D/tirelow.prt", tirelow);
			loadparticle("data/3D/cptext.prt", cptext);
			loadparticle("data/3D/fntext.prt", fntext);
			loadparticle("data/3D/bg.prt", bgst);
			for (var i = 0; i < 19; i++) {
				if ((i == 1) || (i == 7) || (i == 10) || (i == 11) || (i == 12) || (i == 13)) {
					loadOldRad("data/3D/car" + i + ".rad", carobj[i], false, false);
				} else if ((i == 0) || (i == 2) || (i == 6) || (i == 9) || (i == 14) || (i == 15) || (i == 16) || (i == 17) || (i == 18)) {
					loadXRad("data/3D/car" + i + ".xrad", carobj[i], false, false, i);
				} else {
					loadrad3D("data/3D/car" + i + ".r3d", carobj[i]);
				}
				loadrad3D("data/3D/s" + i + ".r3d", shad[i]);
			}
						// Special handling for legacy .rad models (they don't auto-increment dataload)
			for (var i = 0; i < 19; i++) {
				if (i === 0) {
					// Simulate the normal car loading progress for the legacy model
					(function(idx) {
						var checkLoaded = setInterval(function() {
							if (carobj[idx].loaded >= 1) {
								dataload += 31;  // same as normal cars
								clearInterval(checkLoaded);
							}
						}, 100);
					})(i);
				}
			}
			for (var i = 0; i < 19; i++) {
				cartexture[i] = new Image();
				cartexture[i].onload = function () {
					dataload += 9;
				};
				if (HDTextures) {
					cartexture[i].src = "data/3D/textures/car" + i + "_waifu2x_noise-1_scale_x4.0.png";
				} else {
					cartexture[i].src = "data/3D/textures/car" + i + ".png";
				}
			}
			for (var i = 0; i < 19; i++) {
				tireimg[i] = new Image();
				tireimg[i].onload = function () {
					dataload += 2;
				};
				if (HDTextures) {
					tireimg[i].src = "data/3D/textures/t" + i + "_waifu2x_noise-1_scale_x4.0.png";
				} else {
					tireimg[i].src = "data/3D/textures/t" + i + ".png";
				}
			}
			// Uses our global list instead of the old local defb array!
			for (var i = 0; i < 66; i++) {
				if (i != 40) {
					var pName = window.stagePieceNames[i];
					var isCheckpoint = (pName === "checkpoint" || pName === "fixpoint" || pName === "offcheckpoint" || pName === "aircheckpoint");
					//loadrad3D("data/3D/" + pName + ".r3d", build[i]);
					//loadOldRad("data/3D/" + defb[i] + ".rad", build[i], true, isCheckpoint);
					loadXRad("data/3D/" + pName + ".xrad", build[i], true, isCheckpoint);
				}
			}
			loadrad3D("data/3D/sprite.r3d", sprite);
			for (var i = 0; i < 3; i++) {
				spritexture[i] = new Image();
				spritexture[i].onload = function () {
					dataload++;
				};
				if (HDTextures) {
					spritexture[i].src = "data/3D/textures/sp" + i + "_waifu2x_noise-1_scale_x4.0.png";
				} else {
					spritexture[i].src = "data/3D/textures/sp" + i + ".png";
				}
			}
			loadrad3D("data/3D/fixdisk.r3d", fixdisk);
			loadrad3D("data/3D/elec.r3d", elec);
			for (var i = 0; i < 3; i++) {
				loadrad3D("data/3D/exp" + i + ".r3d", explode[i]);
			}
			for (var i = 0; i < 19; i++) {
				loadtgroup(tgroup[i], i);
			}
			loadrad3D("data/3D/bg.r3d", bg3D); //looking for bgselect? its in that file.
			if (isphone) {
				for (var i = 0; i < 6; i++) {
					contimg[i] = new Image();
					contimg[i].onload = function () {
						dataload++;
					};
					contimg[i].src = "data/interface" + rdres + "/cn" + i + ".png";
				}
				rosize = new Image();
				rosize.onload = function () {
					dataload++;
				};
				rosize.src = "data/rotate.png";
			}
			for (var i = 0; i < 6; i++) {
				btimg[i] = new Image();
				btimg[i].onload = function () {
					dataload++;
				};
				btimg[i].src = "data/interface" + rdres + "/btn" + (i + 1) + ".png";
			}
			for (var i = 0; i < 6; i++) {
				muimg[i] = new Image();
				muimg[i].onload = function () {
					dataload++;
				};
				muimg[i].src = "data/interface" + rdres + "/mu" + i + ".png";
			}
			lbar = new Image();
			lbar.onload = function () {
				dataload++;
			};
			lbar.src = "data/interface" + rdres + "/lbar.png";
			rbar = new Image();
			rbar.onload = function () {
				dataload++;
			};
			rbar.src = "data/interface" + rdres + "/rbar.png";
			lckd = new Image();
			lckd.onload = function () {
				dataload++;
			};
			lckd.src = "data/interface" + rdres + "/locked.png";
			rewd = new Image();
			rewd.onload = function () {
				dataload++;
			};
			rewd.src = "data/interface" + rdres + "/reward.png";
			mainbg = new Image();
			mainbg.onload = function () {
				dataload += 402;
			};
			// --- LOAD CLASSIC SCROLLING BACKGROUND ---
			var cBgImg = new Image();
			cBgImg.onload = function() {
				classicBgTexture = gl.createTexture();
				gl.bindTexture(gl.TEXTURE_2D, classicBgTexture);
				gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cBgImg);
				// The magic REPEAT flag allows infinite seamless scrolling!
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
				classicBgLoaded = true;
			};
			cBgImg.src = classicBgImageSrc;
			// -----------------------------------------
			mainbg.src = "data/interface" + rdres + "/mainbg.png";
			rider = new Image();
			rider.onload = function () {
				dataload += 14;
			};
			rider.src = "data/interface" + rdres + "/rider.png";
			logo = new Image();
			logo.onload = function () {
				dataload += 20;
			};
			logo.src = "data/interface" + rdres + "/logo.png";
			for (var i = 0; i < 6; i++) {
				insano[i] = new Image();
				insano[i].onload = function () {
					dataload += 20;
				};
				insano[i].src = "data/interface" + rdres + "/insano" + i + ".png";
			}
			for (var i = 0; i < 8; i++) {
				if ((i < 5) || (!isphone)) {
					inst[i] = new Image();
					inst[i].onload = function () {
						dataload += 13;
					};
					inst[i].src = "data/interface1/int" + (i + 1) + ".png";
				}
			}
			reqload = true;
		}
		if (tiredisk.loaded == 1) {
			dataload++;
			tiredisk.loaded++;
		}
		if (tire.loaded == 1) {
			dataload++;
			tire.loaded++;
		}
		if (tirelow.loaded == 1) {
			dataload++;
			tirelow.loaded++;
		}
		if (cptext.loaded == 1) {
			dataload += 4;
			cptext.loaded++;
		}
		if (fntext.loaded == 1) {
			dataload += 4;
			fntext.loaded++;
		}
		if (bgst.loaded == 1) {
			dataload++;
			bgst.loaded++;
		}
		if ((ground.loaded) && (ground.loaded == (ground.nt + 1))) {
			dataload++;
			ground.loaded++;
		}
		if ((skydom.loaded) && (skydom.loaded == (skydom.nt + 1))) {
			dataload++;
			skydom.loaded++;
		}
		for (var i = 0; i < 19; i++) {
			if (i === 0) {
				// Legacy car - simpler check
				if (carobj[i].loaded >= 1 && !carobj[i].counted) {
					dataload += 31;
					carobj[i].counted = true;
				}
			} else if ((carobj[i].loaded) && (carobj[i].loaded == (carobj[i].nt + 1))) {
				dataload += 31;
				carobj[i].loaded++;
			}
		}
		for (var i = 0; i < 66; i++) {
			if ((i != 40) && (build[i].loaded) && (build[i].loaded == (build[i].nt + 1))) {
				dataload += 7;
				build[i].loaded++;
			}
		}
		for (var i = 0; i < 19; i++) {
			if (tgroup[i].loaded == 1) {
				dataload += 44;
				tgroup[i].loaded++;
			}
		}
		if ((sprite.loaded) && (sprite.loaded == (sprite.nt + 1))) {
			dataload++;
			sprite.loaded++;
		}
		if ((fixdisk.loaded) && (fixdisk.loaded == (fixdisk.nt + 1))) {
			dataload++;
			fixdisk.loaded++;
		}
		if ((elec.loaded) && (elec.loaded == (elec.nt + 1))) {
			dataload++;
			elec.loaded++;
		}
		for (var i = 0; i < 3; i++) {
			if ((explode[i].loaded) && (explode[i].loaded == (explode[i].nt + 1))) {
				dataload += 18;
				explode[i].loaded++;
			}
		}
		if ((bg3D.loaded) && (bg3D.loaded == (bg3D.nt + 1))) {
			dataload += 309;
			bg3D.loaded++;
		}
		//if ((dataload == datacnt) && (pokiready)) {
		if (dataload >= datacnt) {
			//
			//removed this, perhaps a skymad leftover?
			cartextures();
			
			// --- SYNC HARDCODED WHEELS & SHADOWS TO NEW CENTERS ---
			for(var i = 0; i < 19; i++) {
				// Kill the manual shadow adjustments since shadows are now auto-centered!
				shadadj[i] = 0;
				
				if (carobj[i] && carobj[i].cx !== undefined) {
					// Only shift hardcoded wheels. Procedural legacyWheels were shifted in the loader!
					if (!carobj[i].legacyWheels || carobj[i].legacyWheels.length === 0) {
						wly[i][0] -= carobj[i].cy; 
						wly[i][1] -= carobj[i].cy;
						wlz[i][0] -= carobj[i].cz; 
						wlz[i][1] -= carobj[i].cz;
					}
				}
			}
			// ------------------------------------------------------
			
			// --- INJECT LEGACY WHEEL DATA FOR PHYSICS & GRAT ---
			for(var i = 0; i < 19; i++) {
				 if (carobj[i] && carobj[i].legacyWheels && carobj[i].legacyWheels.length > 0) {
					 var lw = carobj[i].legacyWheels;
					 var front = lw[0], rear = lw[0];
					 var maxGrat = -9999;
					 
					 for (var w = 0; w < lw.length; w++) {
						 if (lw[w].z > front.z) front = lw[w];
						 if (lw[w].z < rear.z) rear = lw[w];
						 
						 // EXACT NFM Physics Radius: y + (height * 1.3)
						 var currentGrat = lw[w].y + (lw[w].height * 1.45); //1.3 original
						 if (currentGrat > maxGrat) maxGrat = currentGrat;
					 }
					 
					 wlx[i] = [Math.abs(front.x), Math.abs(rear.x)];
					 wly[i] = [front.y, rear.y];
					 wlz[i] = [front.z, rear.z];
					 wlh[i] = [front.height, rear.height]; 
					 
					 carobj[i].customGrat = maxGrat;
				 }
			}

			createwheels();
			creatdustextures();
			onskip = false;
			sel[0] = getInfo("carsel", "Interger");
			if (sel[0] == -1) {
				sel[0] = 0;
				//onskip = true; //this controls whether the game will immediately start when you load for the first time...
				onautocorrect = 2;
				firstTimeLoaded();
			}
			unlocked = getInfo("unlocked", "Interger");
			if (unlocked == -1) {
				//unlocked = 1;
				unlocked = 17;
			}
			cp.stage = unlocked;
			if (cp.stage == 17) {
				cp.stage = Math.floor(3 + (Math.random() * 13));
				canreset = true;
			}
			/*for (var i = 0; i < 4; i++) {
				rewlocked[i] = getInfo("rewlocked" + i + "", "Interger");
				if (rewlocked[i] == -1) {
					rewlocked[i] = 1;
				}
			}*/
			fredo = 0;
			gameState = 1;
			if (onskip) {
				stageloadtyp = 2;
				stageload = -1;
				gameState = 3;
			}
			for (var i = 0; i < 27; i++) {
				loadsnd(i);
			}
			
			classicLoadSound("three")
			classicLoadSound("two")
			classicLoadSound("one")
			classicLoadSound("go")
			classicLoadSound("checkpoint")
			classicLoadSound("carfixed")
			classicLoadSound("wasted")
			classicLoadSound("firewasted")
			classicLoadSound("finishedfirst")
			classicLoadSound("wastedthem")
			classicLoadSound("powerup")
			
			loadingComplete();
		}
	} else {
		rd.fillStyle = "#000000";
		rd.fillRect(0, 0, canw, canh);
		rd.font = "" + (20 * (mh + mw)) + "px teko";
		rd.textAlign = "left";
		rd.textBaseline = "middle";
		rd.fillStyle = "#FFFFFF";
		rd.fillText("Sorry, your device does not seem to have WEBGL", (30 * mw), (100 * mh));
		rd.fillText("The game will not be able to work without it", (30 * mw), (160 * mh));
		rd.fillText("Please try the game on another device", (30 * mw), (220 * mh));
	}
}
var limr = 0, liml = 0, limt = 0, limb = 0;
var limro = 0, limlo = 0, limto = 0, limbo = 0;
var adod = 0;
var snap = [0, 0, 0];
var lvx = 0, lvy = 1, lvz = 0;
var fogdist = 10700;
var fogc = [];
var skyglass = [];
var hastip = 0;
var tip = [];
function newobo() {
	return {
		typ: 0,
		x: 0,
		z: 0,
		mat: null,
		bnd: [0, 0, 0, 0],
		iscp: 0
	};
}
var nb = 0;
var obo = [];
var stageload = 0;
function loadstage() {
	stageload = 1;
	
	// --- CUSTOM STAGE BYPASS (MOCK XHR) ---
	// If a custom stage was dropped, we create a fake XMLHttpRequest that 
	// instantly feeds your custom text directly into the game's existing parser!
	var rawFile;
	if (window.customStageText) {
		rawFile = {
			readyState: 4,
			status: 200,
			responseText: window.customStageText,
			open: function() {},
			send: function() { 
				if (this.onreadystatechange) this.onreadystatechange(); 
			}
		};
	} else {
		rawFile = new XMLHttpRequest();
	}
	// --------------------------------------
	
	rawFile.open("GET", "data/stages/" + cp.stage + ".txt", true);
	rawFile.onreadystatechange = function () {
		if (rawFile.readyState === 4) {
			if (rawFile.status === 200 || rawFile.status == 0) {
				var allText = rawFile.responseText;
				var readlines = allText.split('\n');
				cp.n = 0;
				cp.nsp = 0;
				nb = 0;
				nf = 0;
				// --- NEW: Reset Infinite Wall Hitboxes ---
				limr = null; liml = null; limt = null; limb = null;
				limro = 0; limlo = 0; limto = 0; limbo = 0;
				// -----------------------------------------
				adod = 0;
				snap = [0, 0, 0];
				var skyc = [];
				var cloudsc = [];
				var cloudtyp = 0;
				lvx = 0;
				lvy = 1;
				lvz = 0;
				window.stagePolysColor = null;
				window.stageCloudsBlend = 0;
				window.stageCloudsHeight = 0;
				
				window.stageHasPolys = false;
				window.stageHasClouds = false;
				window.stageHasMountains = false;
				window.stagePolysMix = -1;
				
				window.stageSoundTrackPitch = 1.0;
				window.stageSoundTrackTempo = 1.0;
				window.stageSoundTrackVolume = 1.0;
				
				var bounds = [0, 0, 0, 0];
				var bounded = false;
				stageLightsOn = false;
				swapRotationAndY = false;
				stagePieceIDCustomStart = false;
				nfmw = false;
				hastip = 0;
				for (var i = 0; i < readlines.length; i++) {
					var line = readlines[i].trim();
					if (strtsWith(line, "name")) {
						cp.name = getStringValue("name", line, 0);
					}
					if (strtsWith(line, "nlaps")) {
						cp.nlaps = getIntValue("nlaps", line, 0);
					}
					if (strtsWith(line, "addon")) {
						adod = getIntValue("addon", line, 0);
					}
					if (strtsWith(line, "soundtrack-name")) {
						stageSoundTrackName = getStringValue("soundtrack-name", line, 0);
					}
					if (strtsWith(line, "soundtrack-volume")) {
						stageSoundTrackVolume = getFloatValue("soundtrack-volume", line, 0);
					}
					if (strtsWith(line, "soundtrack-tempo")) {
						stageSoundTrackTempo = getFloatValue("soundtrack-tempo", line, 0);
					}
					if (strtsWith(line, "soundtrack-pitch")) {
						stageSoundTrackPitch = getFloatValue("soundtrack-pitch", line, 0);
					}
					if (strtsWith(line, "soundtrackfreqmul")) {
						stageSoundTrackPitch = getFloatValue("soundtrackfreqmul", line, 0);
						stageSoundTrackTempo = getFloatValue("soundtrackfreqmul", line, 0);
					}
					if (strtsWith(line, "snap")) {
						snap[0] = (getIntValue("snap", line, 0) / 100);
						snap[1] = (getIntValue("snap", line, 1) / 100);
						snap[2] = (getIntValue("snap", line, 2) / 100);
					}
					if (strtsWith(line, "sky")) {
						skyc[0] = getIntValue("sky", line, 0);
						skyc[1] = getIntValue("sky", line, 1);
						skyc[2] = getIntValue("sky", line, 2);
						stageSky = [skyc[0],skyc[1],skyc[2]];
					}
					if (strtsWith(line, "fog")) {
						fogc[0] = getIntValue("fog", line, 0);
						fogc[1] = getIntValue("fog", line, 1);
						fogc[2] = getIntValue("fog", line, 2);
						stageFog = [fogc[0],fogc[1],fogc[2]];
					}
					if (strtsWith(line, "clouds") || strtsWith(line, "newclouds")) {
						var cmd = strtsWith(line, "newclouds") ? "newclouds" : "clouds";
						cloudsc[0] = getIntValue(cmd, line, 0);
						cloudsc[1] = getIntValue(cmd, line, 1);
						cloudsc[2] = getIntValue(cmd, line, 2);
						var blendVal = getIntValue(cmd, line, 3);
						window.stageCloudsBlend = (blendVal === -1) ? 0 : blendVal;
						var heightVal = getIntValue(cmd, line, 4);
						window.stageCloudsHeight = (heightVal === -1) ? -1000 : heightVal;
						stageClouds = [cloudsc[0], cloudsc[1], cloudsc[2]]; 
						cloudtyp = blendVal; 
						stageCloudsType = cloudtyp;
						window.stageHasClouds = true;
						var arg = getStringValue(cmd, line, 0);
						if (arg === "false" || arg === "0" || arg === "none" || arg === "") {
							window.stageHasClouds = false;
							continue;
						}
					}
					if (strtsWith(line, "mountains") || strtsWith(line, "newmountains")) {
						window.stageHasMountains = true;
						var cmd = strtsWith(line, "newmountains") ? "newmountains" : "mountains";
						var arg = getStringValue(cmd, line, 0);
						if (arg === "false" || arg === "0" || arg === "none" || arg === "") {
							window.stageHasMountains = false;
							continue;
						}
					}
					if (strtsWith(line, "ground")) {
						window.stageGroundColor = [getIntValue("ground", line, 0), getIntValue("ground", line, 1), getIntValue("ground", line, 2)]; 
					}
					if (strtsWith(line, "polys") || strtsWith(line, "newpolys")) {
						// Only apply if 'texture' didn't already override it!
						if (window.stagePolysMix === -1) { 
							var cmd = strtsWith(line, "newpolys") ? "newpolys" : "polys";
							window.stagePolysColor = [
								getIntValue(cmd, line, 0), 
								getIntValue(cmd, line, 1), 
								getIntValue(cmd, line, 2)
							];
							window.stageHasPolys = true;
							var arg = getStringValue(cmd, line, 0);
							if (arg === "false" || arg === "0" || arg === "none" || arg === "") {
								window.stageHasPolys = false;
								continue;
							}
						}
					}
					if (strtsWith(line, "texture")) {
						var rVal = getIntValue("texture", line, 0);
						if (rVal !== -1) {
							// Modern NFMM RGB+Mix texture command!
							window.stagePolysColor = [rVal, getIntValue("texture", line, 1), getIntValue("texture", line, 2)];
							window.stagePolysMix = getIntValue("texture", line, 3);
							window.stageHasPolys = true;
						}
					}
					if ((cp.stage >= 3) && (unlocked == cp.stage) || (tipsAlwaysEnabled)) {
						if (strtsWith(line, "tip")) {
							tip[hastip] = getStringValue("tip", line, 0);
							tip[hastip] = tip[hastip].replace("[", "(");
							tip[hastip] = tip[hastip].replace("]", ")");
							tip[hastip] = tip[hastip].replace(";", ",");
							hastip++;
						}
					}
					if (strtsWith(line, "lightson()")) {
						stageLightsOn = true;
					}
					if (strtsWith(line, "lightswingX")) {
						var an = getIntValue("lightswingX", line, 0);
						lvy = Math.cos(an * (Math.PI / 180));
						an += 90;
						lvx = Math.cos(an * (Math.PI / 180));
					}
					if (strtsWith(line, "lightswingZ")) {
						var an = getIntValue("lightswingZ", line, 0);
						lvy = Math.cos(an * (Math.PI / 180));
						an += 90;
						lvz = Math.cos(an * (Math.PI / 180));
					}
					if (strtsWith(line, "distfog")) {
						fogdist = getIntValue("distfog", line, 0);
					}
					if (strtsWith(line, "fadefrom")) {
						fogdist = getIntValue("fadefrom", line, 0);
						if (fogdist > 10000) fogdist = 10000;
					}
					if (strtsWith(line, "bnd")) {
						for (var k = 0; k < 4; k++) {
							bounds[k] = getIntValue("bnd", line, k);
						}
						bounded = true;
					}
					if (strtsWith(line, "swapRotY()")) {
						swapRotationAndY = true;
					}
					if (strtsWith(line, "nfmw()")) {
						nfmw = true;
					}
					if (strtsWith(line, "modeloffset")) {
						stagePieceIDCustomStart = getIntValue("modeloffset", line, 0);
					}
					if (strtsWith(line, "set")) {
						obo[nb] = newobo();
						obo[nb].mat = mat4.create();
						
						// Extract parameter values between parentheses
						var inner = line.substring(line.indexOf('(') + 1, line.indexOf(')'));
						var params = inner.split(',');
						
						if (stagePieceIDCustomStart) {
							obo[nb].typ = (parseStagePieceId(params[0], 0) - stagePieceIDCustomStart + 10);
						} else {
							obo[nb].typ = (parseStagePieceId(params[0], 0));
						}
						if (bounded) {
							for (var k = 0; k < 4; k++) {
								obo[nb].bnd[k] = bounds[k];
							}
							bounded = false;
						}
						
						obo[nb].x = - (parseFloat(params[1].trim()) / 10);
						obo[nb].z = (parseFloat(params[2].trim()) / 10);
						
						var rot;
						if (params.length >= 5) {
							if (swapRotationAndY) {
								// 5 parameters: type, x, z, y, rotation
								obo[nb].y = - (parseFloat(params[3].trim()) / 10) + 25; //25 cos 0 is 250 in stage code
								rot = parseFloat(params[4].trim());
							} else {
								// 5 parameters: type, x, z, y, rotation
								obo[nb].y = (parseFloat(params[4].trim()) / 10) + 25; //25 cos 0 is 250 in stage code
								rot = parseFloat(params[3].trim());
							}
						} else {
							// 4 parameters: type, x, z, rotation
							obo[nb].y = 0;
							rot = parseFloat(params[3].trim());
						}
						
						mat4.rotate(obo[nb].mat, obo[nb].mat, (rot * (Math.PI / 180)), [0, 1, 0]);
						if (Math.abs(rot) == 90) {
							obo[nb].bx = build[obo[nb].typ].bz;
							obo[nb].bz = build[obo[nb].typ].bx;
						} else {
							obo[nb].bx = build[obo[nb].typ].bx;
							obo[nb].bz = build[obo[nb].typ].bz;
						}
						obo[nb].bx += 15;
						obo[nb].bz += 15;
						obo[nb].by = build[obo[nb].typ].by;
						if (obo[nb].typ == 39) {
							obo[nb].rot = rot;
						}
						if (line.indexOf(")p") != -1) {
							cp.x[cp.n] = obo[nb].x;
							cp.z[cp.n] = obo[nb].z;
							cp.y[cp.n] = obo[nb].y; // Supports height for path nodes
							cp.typ[cp.n] = 0;
							cp.obi[cp.n] = nb;
							if (line.indexOf(")pt") != -1) {
								cp.typ[cp.n] = -1;
							}
							if (line.indexOf(")pr") != -1) {
								cp.typ[cp.n] = -2;
							}
							if (line.indexOf(")po") != -1) {
								cp.typ[cp.n] = -3;
							}
							if (line.indexOf(")ph") != -1) {
								cp.typ[cp.n] = -4;
							}
							cp.n++;
						}
						nb++;
					}
					if (strtsWith(line, "chk")) {
						obo[nb] = newobo();
						obo[nb].mat = mat4.create();
						
						// Extract parameter values between parentheses
						var inner = line.substring(line.indexOf('(') + 1, line.indexOf(')'));
						var params = inner.split(',');
						
						if (stagePieceIDCustomStart) {
							obo[nb].typ = (parseStagePieceId(params[0], 30) - stagePieceIDCustomStart + 10);
						} else {
							obo[nb].typ = (parseStagePieceId(params[0], 30));
						}
						obo[nb].x = - (parseFloat(params[1].trim()) / 10);
						obo[nb].z = (parseFloat(params[2].trim()) / 10);
						
						var rot;
						if ((params.length >= 5) && (obo[nb].typ != 54)) {
							if (swapRotationAndY) {
								// 5 parameters: type, x, z, y, rotation
								obo[nb].y = - (parseFloat(params[3].trim()) / 10) + 25; //25 cos 0 is 250 in stage code
								rot = parseFloat(params[4].trim());
							} else {
								// 5 parameters: type, x, z, y, rotation
								obo[nb].y = (parseFloat(params[4].trim()) / 10) + 25; //25 cos 0 is 250 in stage code
								rot = parseFloat(params[3].trim());
							}
						} else {
							// 4 parameters: type, x, z, rotation
							obo[nb].y = 0.4;
							rot = parseFloat(params[3].trim());
						}
						
						// Vanilla compatibility check for standard air checkpoint (typ 54)
						if (obo[nb].typ == 54) {
							obo[nb].y = - (getFloatValue("chk", line, 4) / 10);
						}
						
						mat4.rotate(obo[nb].mat, obo[nb].mat, (rot * (Math.PI / 180)), [0, 1, 0]);
						
						
						if (Math.abs(rot) == 90) {
							obo[nb].bx = build[obo[nb].typ].bz;
							obo[nb].bz = build[obo[nb].typ].bx;
						} else {
							obo[nb].bx = build[obo[nb].typ].bx;
							obo[nb].bz = build[obo[nb].typ].bz;
						}
						obo[nb].bx += 15;
						obo[nb].bz += 15;
						obo[nb].by = build[obo[nb].typ].by;
						cp.x[cp.n] = obo[nb].x;
						cp.z[cp.n] = obo[nb].z;
						cp.y[cp.n] = obo[nb].y;
						cp.obi[cp.n] = nb;
						if (rot == 0) {
							cp.typ[cp.n] = 1;
						} else {
							cp.typ[cp.n] = 2;
						}
						cp.pcs = cp.n;
						cp.n++;
						cp.obn[cp.nsp] = nb;
						cp.nsp++;
						obo[nb].iscp = cp.nsp;
						nb++;
					}
					if (strtsWith(line, "fix")) {
						obo[nb] = newobo();
						obo[nb].mat = mat4.create();
						
						var inner = line.substring(line.indexOf('(') + 1, line.indexOf(')'));
						var params = inner.split(',');
						
						// --- UPGRADED ID PARSER ---
						if (stagePieceIDCustomStart) {
							obo[nb].typ = (parseStagePieceId(params[0], 31) - stagePieceIDCustomStart + 10);
						} else {
							obo[nb].typ = (parseStagePieceId(params[0], 31));
						}
						obo[nb].x =  - ((parseFloat(params[1]) || 0) / 10);
						obo[nb].z = ((parseFloat(params[2]) || 0) / 10);
						obo[nb].y = ( - ((parseFloat(params[3]) || 0) / 10) + 25);
						var rot = (parseFloat(params[4]) || 0);
						mat4.rotate(obo[nb].mat, obo[nb].mat, (rot * (Math.PI / 180)), [0, 1, 0]);
						if (line.indexOf(")s") != -1) {
							cp.special[nf] = true;
						} else {
							cp.special[nf] = false;
						}
						fi[nf] = nb;
						nf++;
						nb++;
					}
					if (strtsWith(line, "maxr")) {
						var num = getIntValue("maxr", line, 0);
						if (num > 0) {
							var limit =  - (getFloatValue("maxr", line, 1) / 10);
							limr = (limit + 5);
							limro = nb;
							var strt = (getFloatValue("maxr", line, 2) / 10);
							for (var c = 0; c < num; c++) {
								obo[nb] = newobo();
								obo[nb].mat = mat4.create();
								obo[nb].typ = 29;
								obo[nb].x = limit;
								obo[nb].y = 0;
								obo[nb].z = ((c * 480) + strt);
								// --- NEW: Give the wall real collision bounds! ---
								obo[nb].bx = build[29].bx + 15;
								obo[nb].bz = build[29].bz + 15;
								obo[nb].by = build[29].by;
								nb++;
							}
						}
					}
					if (strtsWith(line, "maxl")) {
						var num = getIntValue("maxl", line, 0);
						if (num > 0) {
							var limit =  - (getFloatValue("maxl", line, 1) / 10);
							liml = (limit - 5);
							limlo = nb;
							var strt = (getFloatValue("maxl", line, 2) / 10);
							for (var c = 0; c < num; c++) {
								obo[nb] = newobo();
								obo[nb].mat = mat4.create();
								obo[nb].typ = 29;
								obo[nb].x = limit;
								obo[nb].y = 0;
								obo[nb].z = ((c * 480) + strt);
								mat4.rotate(obo[nb].mat, obo[nb].mat, (180 * (Math.PI / 180)), [0, 1, 0]);
								// --- NEW: Give the wall real collision bounds! ---
								obo[nb].bx = build[29].bx + 15;
								obo[nb].bz = build[29].bz + 15;
								obo[nb].by = build[29].by;
								nb++;
							}
						}
					}
					if (strtsWith(line, "maxt")) {
						var num = getIntValue("maxt", line, 0);
						if (num > 0) {
							var limit = (getFloatValue("maxt", line, 1) / 10);
							limt = (limit - 5);
							limto = nb;
							var strt = (-getFloatValue("maxt", line, 2) / 10);
							for (var c = 0; c < num; c++) {
								obo[nb] = newobo();
								obo[nb].mat = mat4.create();
								obo[nb].typ = 29;
								obo[nb].x = ( - (c * 480) + strt);
								obo[nb].y = 0;
								obo[nb].z = limit;
								mat4.rotate(obo[nb].mat, obo[nb].mat, (90 * (Math.PI / 180)), [0, 1, 0]);
								// --- NEW: Swap BX and BZ because the wall is rotated 90 degrees! ---
								obo[nb].bx = build[29].bz + 15;
								obo[nb].bz = build[29].bx + 15;
								obo[nb].by = build[29].by;
								nb++;
							}
						}
					}
					if (strtsWith(line, "maxb")) {
						var num = getIntValue("maxb", line, 0);
						if (num > 0) {
							var limit = (getFloatValue("maxb", line, 1) / 10);
							limb = (limit + 5);
							limbo = nb;
							var strt = (-getFloatValue("maxb", line, 2) / 10);
							for (var c = 0; c < num; c++) {
								obo[nb] = newobo();
								obo[nb].mat = mat4.create();
								obo[nb].typ = 29;
								obo[nb].x = ( - (c * 480) + strt);
								obo[nb].y = 0;
								obo[nb].z = limit;
								mat4.rotate(obo[nb].mat, obo[nb].mat, (-90 * (Math.PI / 180)), [0, 1, 0]);
								// --- NEW: Swap BX and BZ because the wall is rotated -90 degrees! ---
								obo[nb].bx = build[29].bz + 15;
								obo[nb].bz = build[29].bx + 15;
								obo[nb].by = build[29].by;
								nb++;
							}
						}
					}
				}
				cp.insih();
				sortcars(cp.stage);
				inishinter();
				inishcars();
				inishcontrol();
				inishmad();
				inishrecord();
				//skytextureskytexture(skyc, fogc, cloudsc, cloudtyp);
				// --- PROCEDURAL GENERATOR ---
				// Calculate classic 0-10 Sky Blending before generating!
				var blend = window.stageCloudsBlend;
				var blendedClouds = [
					Math.floor((cloudsc[0] * (10 - blend) + skyc[0] * blend) / 10),
					Math.floor((cloudsc[1] * (10 - blend) + skyc[1] * blend) / 10),
					Math.floor((cloudsc[2] * (10 - blend) + skyc[2] * blend) / 10)
				];
				window.groundChunks = window.groundChunks || [];
				generateProceduralEnvironment(skyc, fogc, blendedClouds); 
				// -----------------------------
				for (var i = 0; i < 3; i++) {
					skyglass[i] = Math.round(((skyc[i] * 2) + 70) / 3);
				}
				gamecartextures();
				createsparks();
				colorcptext();
				nchp = 0;
				nspr = 0;
				ndst = 0;
				nexp = 0;
				if (stageloadtyp != 2) {
					var opsnap = [ - (snap[0] * 3),  - (snap[1] * 3),  - (snap[2] * 3)];
					setworld(opsnap, fogc, 0, 1, 0, 10700);
				} else {
					setworld(snap, fogc, lvx, lvy, lvz, fogdist);
				}
				window.updateEnvironment({ lightDir: [0.0, 1.0, 0.0] });
				stageload = 2;
			}
		}
	};
	rawFile.send(null);
}
var nf = 0;
var fi = [];
var onelec = false;
function cpanimate() {
	for (var i = 0; i < nf; i++) {
		mat4.rotate(obo[fi[i]].mat, obo[fi[i]].mat, (11 * physicsMultiplier * (Math.PI / 180)), [0, 0, 1]);
	}
	fixdisk.ont++;
	if (fixdisk.ont == 5) {
		fixdisk.ont = 0;
	}
	if (onelec) {
		elec.mat = mat4.create();
		mat4.rotate(elec.mat, elec.mat, (camxz * (Math.PI / 180)), [0, -1, 0]);
		mat4.rotate(elec.mat, elec.mat, (camzy * (Math.PI / 180)), [-1, 0, 0]);
		elec.ont++;
		if (elec.ont == 5) {
			elec.ont = 0;
		}
	}
	if (cp.stage == 1) {
		chkflk++;
	} else {
		chkflk += 0.2;
	}
	if (chkflk >= 5) {
		chkflk = 0;
	}
	if (1 == 2) /*(oncheckpoint != -1)*/ { 
		cptext.x = obo[cp.obn[oncheckpoint]].x;
		cptext.y = (obo[cp.obn[oncheckpoint]].y + 80);
		cptext.z = obo[cp.obn[oncheckpoint]].z;
		for (var i = 0; i < 16; i++) {
			cptext.mat[i] = obo[cp.obn[oncheckpoint]].mat[i];
		}
		var flipit = false;
		if (Math.abs(cptext.mat[8]) > Math.abs(cptext.mat[10])) {
			if (camx < cptext.x) {
				cptext.x -= 6.7;
			} else {
				cptext.x += 6.7;
			}
			if ((cptext.mat[8] > 0) && (camx < cptext.x)) {
				flipit = true;
			}
			if ((cptext.mat[8] < 0) && (camx > cptext.x)) {
				flipit = true;
			}
		} else {
			if (camz < cptext.z) {
				cptext.z -= 6.7;
			} else {
				cptext.z += 6.7;
			}
			if ((cptext.mat[10] > 0) && (camz < cptext.z)) {
				flipit = true;
			}
			if ((cptext.mat[10] < 0) && (camz > cptext.z)) {
				flipit = true;
			}
		}
		if (flipit) {
			mat4.rotate(cptext.mat, cptext.mat, (180 * (Math.PI / 180)), [0, 1, 0]);
		}
		if (onlastcheck) {
			for (var i = 0; i < 16; i++) {
				fntext.mat[i] = cptext.mat[i];
			}
			fntext.x = obo[cp.obn[oncheckpoint]].x;
			fntext.y = (obo[cp.obn[oncheckpoint]].y + 52);
			fntext.z = obo[cp.obn[oncheckpoint]].z;
		}
	}
}
var nchp = 0;
var chip = [];
var carnchp = [0, 0, 0, 0, 0, 0, 0];
function chipaway(c, x, y, z, ctmag, vertIdx) {
	if ((carnchp[c] < 120) && (!onpausefr)) {
		var ui = -1;
		for (var i = 0; i < nchp; i++) {
			if (chip[i].loaded == 0) {
				ui = i;
				break;
			}
		}
		if (ui == -1) {
			ui = nchp;
			nchp++;
			carnchp[c]++;
		}
		if (ctmag > 0.4) {
			ctmag = 0.3;
		}
		if (ctmag < -0.4) {
			ctmag = -0.3;
		}
		chip[ui] = newrad3D();
		chip[ui].rx = ((x * car[c].mat[0]) + (y * car[c].mat[4]) + (z * car[c].mat[8]));
		chip[ui].ry = ((x * car[c].mat[1]) + (y * car[c].mat[5]) + (z * car[c].mat[9]));
		chip[ui].rz = ((x * car[c].mat[2]) + (y * car[c].mat[6]) + (z * car[c].mat[10]));
		chip[ui].cn = c;
		chip[ui].vx = (ctmag * (30 - (Math.random() * 60)));
		chip[ui].vy = (ctmag * (30 - (Math.random() * 60)));
		chip[ui].vz = (ctmag * (30 - (Math.random() * 60)));
		chip[ui].rtn1 = Math.floor(Math.random() * 5);
		if (chip[ui].rtn1 < 3) {
			chip[ui].rtn1mag = (Math.random() * 60);
		}
		chip[ui].rtn2 = Math.floor(Math.random() * 5);
		if (chip[ui].rtn2 < 3) {
			chip[ui].rtn2mag = (Math.random() * 60);
		}
		var ox = [];
		ox[0] = 0;
		var avox = 0;
		for (var i = 1; i < 3; i++) {
			ox[i] = (ox[0] + (ctmag * (10 - (Math.random() * 20))));
			avox += ox[i];
		}
		avox = (avox / 2);
		for (var i = 0; i < 3; i++) {
			ox[i] -= ((avox / 2) * (1 - (Math.random() * Math.random())));
		}
		var oy = [];
		oy[0] = 0;
		var avoy = 0;
		for (var i = 1; i < 3; i++) {
			oy[i] = (oy[0] + (ctmag * (10 - (Math.random() * 20))));
			avoy += oy[i];
		}
		avoy = (avoy / 2);
		for (var i = 0; i < 3; i++) {
			oy[i] -= ((avoy / 2) * (1 - (Math.random() * Math.random())));
		}
		var oz = [];
		oz[0] = 0;
		var avoz = 0;
		for (var i = 1; i < 3; i++) {
			oz[i] = (oz[0] + (ctmag * (10 - (Math.random() * 20))));
			avoz += oz[i];
		}
		avoz = (avoz / 2);
		for (var i = 0; i < 3; i++) {
			oz[i] -= ((avoz / 2) * (1 - (Math.random() * Math.random())));
		}
		var rmx = ((oy[1] - oy[0]) * (oz[2] - oz[0]) - (oz[1] - oz[0]) * (oy[2] - oy[0]));
		var rmy = ((oz[1] - oz[0]) * (ox[2] - ox[0]) - (ox[1] - ox[0]) * (oz[2] - oz[0]));
		var rmz = ((ox[1] - ox[0]) * (oy[2] - oy[0]) - (oy[1] - oy[0]) * (ox[2] - ox[0]));
		var nlen = Math.sqrt((rmx * rmx) + (rmy * rmy) + (rmz * rmz)) || 1.0;
		var normx = (rmx / nlen);
		var normy = (rmy / nlen);
		var normz = (rmz / nlen);
		var indice = [];
		var vert = [];
		var norm = [];
		var texu = [];
		for (var i = 0; i < 3; i++) {
			indice[i] = i;
			vert[(i * 3)] = ox[i];
			vert[((i * 3) + 1)] = oy[i];
			vert[((i * 3) + 2)] = oz[i];
			norm[(i * 3)] = normx;
			norm[((i * 3) + 1)] = normy;
			norm[((i * 3) + 2)] = normz;
			texu[(i * 2)] = car[c].ctxl[0];
			texu[((i * 2) + 1)] = car[c].ctxl[1];
		}
		chip[ui].ni = 3;
		chip[ui].nt = 1;
		var roni = Math.random();
		if (roni > 0.334) {
			chip[ui].ownshade = true;
		}
		if (roni > 0.667) {
			chip[ui].ownlight = true;
		}
		var carRad = carobj[car[c].typ];
		chip[ui].vbuf = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, chip[ui].vbuf);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vert), gl.STATIC_DRAW);
		chip[ui].nbuf = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, chip[ui].nbuf);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(norm), gl.STATIC_DRAW);
		chip[ui].ibuf = gl.createBuffer();
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, chip[ui].ibuf);
		gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indice), gl.STATIC_DRAW);

		if (carRad.isLegacyRad && carRad.vertColors) {
			var ci = (vertIdx !== undefined ? vertIdx : 0) * 4;
			var r = carRad.vertColors[ci] ?? 0.5;
			var g = carRad.vertColors[ci + 1] ?? 0.5;
			var b = carRad.vertColors[ci + 2] ?? 0.5;
			var a = carRad.vertColors[ci + 3] ?? 1.0;
			var col = new Float32Array([r,g,b,a, r,g,b,a, r,g,b,a]);
			chip[ui].cbuf = gl.createBuffer();
			gl.bindBuffer(gl.ARRAY_BUFFER, chip[ui].cbuf);
			gl.bufferData(gl.ARRAY_BUFFER, col, gl.STATIC_DRAW);
			chip[ui].usesSpecialLighting = false;
			if (a < 1.0) chip[ui].alpha = 1;
		} else {
			chip[ui].tbuf = gl.createBuffer();
			gl.bindBuffer(gl.ARRAY_BUFFER, chip[ui].tbuf);
			gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(texu), gl.STATIC_DRAW);
			chip[ui].texture = carRad.texture[1];
		}
		chip[ui].mat = mat4.create();
		chip[ui].loaded = 1;
	}
}
function chipsfly() {
	var nfly = false;
	for (var i = 0; i < nchp; i++) {
		if (chip[i].loaded) {
			chip[i].x = (car[chip[i].cn].x + chip[i].rx);
			chip[i].y = (car[chip[i].cn].y + chip[i].ry);
			chip[i].z = (car[chip[i].cn].z + chip[i].rz);
			chip[i].rx += (chip[i].vx * physicsMultiplier);
			chip[i].ry += (chip[i].vy * physicsMultiplier);
			chip[i].rz += (chip[i].vz * physicsMultiplier);
			chip[i].vy -= (0.7 * physicsMultiplier);
			if (chip[i].rtn1 < 3) {
				var a1rot = [0, 0, 0];
				a1rot[chip[i].rtn1] = 1;
				mat4.rotate(chip[i].mat, chip[i].mat, (chip[i].rtn1mag * (Math.PI / 180)), a1rot);
			}
			if (chip[i].rtn2 < 3) {
				var a2rot = [0, 0, 0];
				a2rot[chip[i].rtn2] = 1;
				mat4.rotate(chip[i].mat, chip[i].mat, (chip[i].rtn2mag * (Math.PI / 180)), a2rot);
			}
			if (frgm >= physicsMultiplier) {
				chip[i].loaded++;
				if (chip[i].loaded == 100) {
					chip[i].loaded = 0;
				}
			}
			if (chip[i].y < 0) {
				chip[i].loaded = 0;
			}
			if (chip[i].loaded == 0) {
				if (chip[i].vbuf) { gl.deleteBuffer(chip[i].vbuf); chip[i].vbuf = null; }
				if (chip[i].nbuf) { gl.deleteBuffer(chip[i].nbuf); chip[i].nbuf = null; }
				if (chip[i].tbuf) { gl.deleteBuffer(chip[i].tbuf); chip[i].tbuf = null; }
				if (chip[i].cbuf) { gl.deleteBuffer(chip[i].cbuf); chip[i].cbuf = null; }
				if (chip[i].ibuf) { gl.deleteBuffer(chip[i].ibuf); chip[i].ibuf = null; }
				chip[i].texture = null;
			} else {
				nfly = true;
			}
		}
	}
	if (!nfly) {
		nchp = 0;
		carnchp = [0, 0, 0, 0, 0, 0, 0];
	}
}
function newsprk() {
	return {
		typ: 0,
		stat: 0,
		x: 0,
		y: 0,
		z: 0,
		sp: 0,
		mat: null
	};
}
var nspr = 0;
var sprk = [];
function sprks(cn, x, y, z, sx, sy, sz, cap) {
	var vdist = Math.sqrt((sx * sx) + (sy * sy) + (sz * sz));
	if ((vdist > 5) && (!onpausefr)) {
		if (gameState == 7) {
			recordsprks(cn, x, y, z, sx, sy, sz, cap);
		}
		var oli = 1;
		if (cap == 2) {
			if (Math.random() > Math.random()) {
				oli = 2;
			}
		}
		for (var ka = 0; ka < oli; ka++) {
			var ui = -1;
			for (var i = 0; i < nspr; i++) {
				if (sprk[i].stat == 0) {
					ui = i;
					break;
				}
			}
			if (ui == -1) {
				ui = nspr;
				nspr++;
			}
			sprk[ui] = newsprk();
			sprk[ui].typ = Math.floor(Math.random() * 6);
			if (sprk[ui].typ == 6) {
				sprk[ui].typ = 0;
			}
			sprk[ui].x = (x + ((Math.random() * 3) - 1.5));
			if (cap == 2) {
				sprk[ui].y = (y + (wlh[cn][0] * 2.4) + ((Math.random() * 3) - 1.5));
			} else {
				sprk[ui].y = (y + (Math.random() * 2));
			}
			sprk[ui].z = (z + ((Math.random() * 3) - 1.5));
			if (cap == 2) {
				sy -= (Math.random() * 1);
			} else {
				sx += ((Math.random() * 1) - 0.5);
				sz += ((Math.random() * 1) - 0.5);
			}
			sprk[ui].sp = (32 - (Math.random() * 2) - vdist);
			sprk[ui].sp *= 0.4;
			sprk[ui].mat = mat4.create();
			var vx =  - (sx / vdist);
			var vy =  - (sy / vdist);
			var vz =  - (sz / vdist);
			sprk[ui].mat[8] = vx;
			sprk[ui].mat[9] = vy;
			sprk[ui].mat[10] = vz;
			sprk[ui].mat[0] = vz;
			sprk[ui].mat[1] = 0;
			sprk[ui].mat[2] = vx;
			sprk[ui].mat[4] = -vx;
			sprk[ui].mat[5] = Math.sqrt(1 - (vy * vy));
			sprk[ui].mat[6] = -vz;
			sprk[ui].stat = 1;
		}
	}
}
function sprksfly() {
	var nfly = false;
	for (var i = 0; i < nspr; i++) {
		if (sprk[i].stat != 0) {
			sprk[i].x += (sprk[i].mat[8] * sprk[i].sp * physicsMultiplier);
			sprk[i].y += (sprk[i].mat[9] * sprk[i].sp * physicsMultiplier);
			sprk[i].z += (sprk[i].mat[10] * sprk[i].sp * physicsMultiplier);
			sprk[i].stat++;
			if (sprk[i].stat == 8) {
				sprk[i].stat = 0;
			} else {
				nfly = true;
			}
		}
	}
	if (!nfly) {
		nspr = 0;
	}
}
function newdust() {
	return {
		stg: 0,
		x: 0,
		dy: 0,
		y: 0,
		z: 0,
		sx: 0,
		sz: 0,
		rot: 0,
		mag: 0,
		mat: null,
		tx: 0,
		ta: 0
	};
}
var ndst = 0;
var dust = [];
var dwer = [];
function dustup(tskd, c, mst, x, y, z, sx, sz, smag, tlt, capsz) {
	var tilted = false;
	if ((tlt > 5) && (mst == 0 || mst == 2)) {
		tilted = true;
	}
	if ((tlt < -5) && (mst == 1 || mst == 3)) {
		tilted = true;
	}
	var bk = ((Math.sqrt((sx * sx) + (sz * sz)) - 4) / 16);
	if (bk > 1) {
		bk = 1;
	}
	if ((bk > 0.2) && (!tilted) && (!onpausefr)) {
		if (gameState == 7) {
			recordust(tskd, c, mst, x, y, z, sx, sz, smag, tlt, capsz);
		}
		var ui = -1;
		for (var i = 0; i < ndst; i++) {
			if (dust[i].stg == 0) {
				ui = i;
				break;
			}
		}
		if (ui == -1) {
			ui = ndst;
			ndst++;
		}
		if (!dust[ui]) {
			dust[ui] = newdust();
			dust[ui].mat = mat4.create();
		}
		if (!capsz) {
			var fk = Math.random();
			dust[ui].x = ((x + (car[c].x * fk)) / (1 + fk));
			dust[ui].z = ((z + (car[c].z * fk)) / (1 + fk));
			dust[ui].dy = ((y + (car[c].y * fk)) / (1 + fk));
		} else {
			dust[ui].x = ((x + (car[c].x + sx)) / 2);
			dust[ui].z = ((z + (car[c].z + sz)) / 2);
			dust[ui].dy = y;
		}
		if (dust[ui].y < 0) {
			dust[ui].y = 0;
		}
		dust[ui].mag = (0.2 + (smag * bk * 0.8));
		var ron = Math.floor(4 * Math.random());
		if (ron == 4) {
			ron = 0;
		}
		dust[ui].rot = ((90 * ron) - 90);
		var sk = (0.1 + Math.random());
		if (sk > 1) {
			sk = 1;
		}
		dust[ui].sx = (sx * sk);
		dust[ui].sz = (sz * sk);
		dust[ui].stg = 1;
		dust[ui].tx = Math.floor(Math.random() * 3);
		if (dust[ui].tx == 3) {
			dust[ui].tx = 0;
		}
		if (tskd == 2) {
			dust[ui].tx += 3;
		}
		if (tskd == 1) {
			dust[ui].tx += 6;
		}
		dust[ui].ta = 0;
		if (!dust[ui]) {
			dust[ui] = newdust();
			dust[ui].mat = mat4.create();
		}
		dwer[ui] = ui;
	}
}

var _dustWer = [];
var _dustDist = [];

function dustfly() {
	var nfly = false;
	for (var i = 0; i < ndst; i++) {
		if (dust[i].stg != 0) {
			if (!onpausefr) {
	dust[i].x += (dust[i].sx / (dust[i].stg + 1)) * tpsScale;
	dust[i].z += (dust[i].sz / (dust[i].stg + 1)) * tpsScale;
	dust[i].y = (dust[i].dy + (3 * dust[i].mag));
}
			var fct = (1 / Math.sqrt((dust[i].sx * dust[i].sx) + (dust[i].sz * dust[i].sz)));
			var vfx = (dust[i].sx * fct * dust[i].sx * fct);
			var vfz = (dust[i].sz * fct * dust[i].sz * fct);
			var mlt = 1;
			if (vfx > vfz) {
				mlt = (1 + (1 - Math.abs((mcos(camxz) * mcos(camxz)) - vfx)));
			} else {
				mlt = (1 + (1 - Math.abs((msin(camxz) * msin(camxz)) - vfz)));
			}
			if (!dust[i].mat) dust[i].mat = mat4.create();
			else mat4.identity(dust[i].mat);
			mat4.rotate(dust[i].mat, dust[i].mat, (camxz * (Math.PI / 180)), [0, -1, 0]);
			mat4.rotate(dust[i].mat, dust[i].mat, (camzy * (Math.PI / 180)), [-1, 0, 0]);
			mat4.rotate(dust[i].mat, dust[i].mat, (dust[i].rot * (Math.PI / 180)), [0, 0, 1]);
			var kmt = 0;
			if (Math.abs(dust[i].rot) == 90) {
				kmt = 1;
			}
			for (var k = 0; k < 3; k++) {
				var mt = 1;
				if (k == kmt) {
					mt = mlt;
				}
				dust[i].mat[(k * 4)] *= (dust[i].mag * mt);
				dust[i].mat[((k * 4) + 1)] *= (dust[i].mag * mt);
				dust[i].mat[((k * 4) + 2)] *= (dust[i].mag * mt);
			}
			if (!onpausefr) {
	dust[i].mag += (0.05 + (Math.random() * 0.05)) * tpsScale;
	if (dust[i].stg >= 2) {
		dust[i].ta += 0.45 * tpsScale;
		if (dust[i].ta > 4) dust[i].ta = 4;
	}
	if (dust[i].stg >= 10) {
		dust[i].stg = 0;
	} else {
		dust[i].stg += tpsScale;
		nfly = true;
	}
} else {
				nfly = true;
			}
		}
	}
	if (nfly) {
		var wer = _dustWer;
		var dustd = _dustDist;
		for (var i = 0; i < ndst; i++) {
			wer[i] = 0;
			dustd[i] = pyd(dust[i].x, camx, dust[i].y, camy, dust[i].z, camz);
		}
		for (var i = 0; i < ndst; i++) {
			for (var j = (i + 1); j < ndst; j++) {
				if (dustd[i] < dustd[j]) {
					wer[i]++;
				} else {
					wer[j]++;
				}
			}
			dwer[wer[i]] = i;
		}
	} else {
		ndst = 0;
	}
}
function newexp() {
	return {
		x: 0,
		y: 0,
		z: 0,
		rot: 0,
		vy: 0,
		vsx: 0,
		vsy: 0,
		vsz: 0,
		typ: 0,
		ani: -1,
		size: 0,
		mat: null,
		first: false
	};
}
var nexp = 0;
var exp = [];
var ewer = [];
function firexp(c, vsx, vsy, vsz) {
	var ui = -1;
	for (var i = 0; i < nexp; i++) {
		if (!exp[i]) continue;
		if (exp[i].ani == -1) {
			ui = i;
			break;
		}
	}
	if (ui == -1) {
		ui = nexp;
		nexp++;
	}
	var rad = carobj[car[c].typ];
	// --- BYPASS FOR LEGACY .RAD MODELS ---
	if (rad.isLegacyRad) {
		return;
	}
	var ir = Math.floor(rad.ni * Math.random());
	if (ir == rad.ni) {
		ir = 0;
	}
	exp[ui] = newexp();
	exp[ui].x = (car[c].x + (rad.dvert[(ir * 3)] * car[c].mat[0]) + (rad.dvert[((ir * 3) + 1)] * car[c].mat[4]) + (rad.dvert[((ir * 3) + 2)] * car[c].mat[8]));
	exp[ui].y = (car[c].y + (rad.dvert[(ir * 3)] * car[c].mat[1]) + (rad.dvert[((ir * 3) + 1)] * car[c].mat[5]) + (rad.dvert[((ir * 3) + 2)] * car[c].mat[9]));
	exp[ui].z = (car[c].z + (rad.dvert[(ir * 3)] * car[c].mat[2]) + (rad.dvert[((ir * 3) + 1)] * car[c].mat[6]) + (rad.dvert[((ir * 3) + 2)] * car[c].mat[10]));
	exp[ui].vsx = vsx;
	exp[ui].vsy = vsy;
	exp[ui].vsz = vsz;
	exp[ui].vy = (0.4 + (Math.random() * 0.2));
	exp[ui].size = (0.6 + (Math.random() * 0.6));
	exp[ui].rot = (360 * Math.random());
	exp[ui].typ = Math.floor(Math.random() * 3);
	if (exp[ui].typ == 3) {
		exp[ui].typ = 0;
	}
	exp[ui].ani = 0;
	exp[ui].mat = mat4.create();
	exp[ui].first = false;
	ewer[ui] = ui;
}
function expburn() {
	var nfly = false;
	for (var i = 0; i < nexp; i++) {
		if (!exp[i]) continue;
		if (exp[i].ani != -1) {
			exp[i].mat = mat4.create();
			mat4.rotate(exp[i].mat, exp[i].mat, (camxz * (Math.PI / 180)), [0, -1, 0]);
			mat4.rotate(exp[i].mat, exp[i].mat, (camzy * (Math.PI / 180)), [-1, 0, 0]);
			mat4.rotate(exp[i].mat, exp[i].mat, (exp[i].rot * (Math.PI / 180)), [0, 0, 1]);
			for (var k = 0; k < 3; k++) {
				exp[i].mat[(k * 4)] *= exp[i].size;
				exp[i].mat[((k * 4) + 1)] *= exp[i].size;
				exp[i].mat[((k * 4) + 2)] *= exp[i].size;
			}
			exp[i].y += exp[i].vy;
			if (exp[i].first) {
				exp[i].x += (exp[i].vsx * physicsMultiplier);
				exp[i].vsx *= 0.95;
				exp[i].y += (exp[i].vsy * physicsMultiplier);
				exp[i].vsy *= 0.95;
				exp[i].z += (exp[i].vsz * physicsMultiplier);
				exp[i].vsz *= 0.95;
				exp[i].size += (exp[i].size * 0.05 * physicsMultiplier);
				exp[i].ani += (0.85 * physicsMultiplier);
			} else {
				exp[i].first = true;
			}
			if (exp[i].ani >= 6) {
				exp[i].ani = -1;
			} else {
				nfly = true;
			}
		}
	}
	if (nfly) {
		var wer = [];
		var expd = [];
		for (var i = 0; i < nexp; i++) {
			if (!exp[i]) continue;
			wer[i] = 0;
			expd[i] = pyd(exp[i].x, camx, exp[i].y, camy, exp[i].z, camz);
		}
		for (var i = 0; i < nexp; i++) {
			for (var j = (i + 1); j < nexp; j++) {
				if (expd[i] < expd[j]) {
					wer[i]++;
				} else {
					wer[j]++;
				}
			}
			ewer[wer[i]] = i;
		}
	} else {
		nexp = 0;
	}
}
function newsmoke() {
	return {
		x: 0,
		y: 0,
		z: 0,
		sx: 0,
		sy: 0,
		rot: 0,
		mat: null
	};
}
var smoke = [];
for (var i = 0; i < 3; i++) {
	smoke[i] = newsmoke();
}


var camx = 0, camy = 0, camz = 0;
var camzy = 30, camxz = -90;
var cmat = null;
var camode = 0;
var cim = 0;
var cim2 = 0;
var lookback = 0;
var bcxz = 0;
var high = false;
var vxz = 0;
var adv = 50;
var ronf = 0;
var vert = false;
var td = false;
var htrns = 0;
function gameworks() {
	
	if (dynamicFOV) {
		var fieldOfView = (((FOV + speed[0] / 1.2) * Math.PI) / 180);
		speedDifference = Math.abs(speed[0] - oldSpeed);
		if (speed[0] > oldSpeed) {
			//console.log("Accelerated by " + speedDifference + "!");
			oldSpeed = (speed[0] + oldSpeed) * 0.51
			var fieldOfView = (((FOV + oldSpeed / 1.2) * Math.PI) / 180);
		}
		if (speed[0] < oldSpeed) {
			//console.log("Decelerated by " + speedDifference + "!");
			oldSpeed = (speed[0] + oldSpeed) * 0.49;
			var fieldOfView = (((FOV + oldSpeed / 1.2) * Math.PI) / 180);
		}
	} else {
		var fieldOfView = ((FOV * Math.PI) / 180);
	}
	window.globalFieldOfView = fieldOfView;
	
	var aspect = (canw / canh);
	// Increased zNear from 0.1 to 2.0 to give the depth buffer MUCH better precision 
	// over long distances, which prevents Z-fighting on the cars/track.
	var zNear = 4.0; 
	
	// Massively pushed back the Far Clipping Plane to 150,000 to prevent 
	// the distant procedural clouds and mountains from being sliced invisible!
	//var zFar = 100000.0;
	var zFar = 500; 
	
	// 1. Dynamic Matrix (For Cars & Ground)
	cmat = mat4.create();
	mat4.perspective(cmat, fieldOfView, aspect, zNear, zFar);

	// 2. Static Matrix (For Skybox)
	var staticFov = (FOV * Math.PI) / 180;
	window.skyCmat = mat4.create();
	mat4.perspective(window.skyCmat, staticFov, aspect, zNear, zFar);
	onelec = false;
	if (gameState == 7) {
		if (raceStartCountdown == 0) {
			drive();
			setwheelspos();
			if (!window.useRaycastShadows) {
				shadoworks();
			}
			chipsfly();
			sprksfly();
			dustfly();
			expburn();
			cpanimate();
			record();
			checkstat();
			control();
			drawinter();
			enginsnd();
			u[0].airShift = false;
		} else {
			if (raceStartCountdown == 186) {
				adv = 190;
				camzy = 40;
				vxz = 250;
				cim = 3;
				high = true;
				ronf = 0;
				camode = 1;
			}
			countdownTicked = false;
countdownAccum += tpsScale;
if (countdownAccum >= 1.0) {
	countdownAccum -= 1.0;
	countdownTicked = true;
	if (raceStartCountdown != 0) {
		raceStartCountdown--;
	}
}
			setwheelspos();
			shadoworks();
			cpanimate();
			drawinter();
			var usedskip = false;
			if (raceStartCountdown < 65) {
				enginsnd();
			} else {
				if ((cp.stage == 2) && (unlocked == 2) && (shownbordo != 2)) {
					drawonbordo();
				}
				if ((cp.stage == 4) && (unlocked == 4) && (shownbordo != 4)) {
					drawonbordo();
				}
			}
			if (raceStartCountdown > 65) {
				if (enter == 1 || u[0].handb || (mdown)) {
					raceStartCountdown = 65;
					if (enter == 1) {
						enter = 2;
					}
					u[0].handb = false;
					usedskip = true;
				}
			}
			if (raceStartCountdown == 65) {
				vert = false;
				adv = 90;
				vxz = 0;
				cim = 0;
				high = false;
				ronf = 0;
				camode = 0;
				revfase = 0;
				reqpbr = 1;
				rd.fillStyle = "#FFFFFF";
				rd.fillRect(0, 0, canw, canh);
				if ((cp.stage == 2) && (unlocked == 2) && (shownbordo != 2) && (!usedskip)) {
					shownbordo = 2;
				}
				if ((cp.stage == 4) && (unlocked == 4) && (shownbordo != 4) && (!usedskip)) {
					shownbordo = 4;
				}
			}
			if (raceStartCountdown >= 183) {
				if (raceStartCountdown == 183) {
					rd.globalAlpha = 0.5;
				}
				rd.fillStyle = "#FFFFFF";
				rd.fillRect(0, 0, canw, canh);
				rd.globalAlpha = 1;
			}
		}
	}
	if (gameState == 8) {
		replay();
		setwheelspos();
		shadoworks();
		chipsfly();
		sprksfly();
		dustfly();
		expburn();
		cpanimate();
		drawreplay()
	}
	if (gameState == 10) {
		hreplay();
		setwheelspos();
		shadoworks();
		if (!onpausefr) {
			chipsfly();
			sprksfly();
		}
		dustfly();
		expburn();
		cpanimate();
		drawhreplay();
	}
	if (camode == 0) {
		campzy = pzy[0];
		while (campzy > 270) {
			campzy -= 360;
		}
		camzy = 10;
		campzy = 25;
		var bado = (2 + (Math.abs(bcxz) / 4));
		if (bado > 20) {
			bado = 20;
		}
		bado *= physicsMultiplier;
		if (lookback != 0) {
			if (lookback == 1) {
				if (bcxz < 180) {
					bcxz += bado;
				}
				if (bcxz > 180) {
					bcxz = 180;
				}
			}
			if (lookback == -1) {
				if (bcxz > -180) {
					bcxz -= bado;
				}
				if (bcxz < -180) {
					bcxz = -180;
				}
			}
		} else {
			if (Math.abs(bcxz) > bado) {
				if (bcxz > 0) {
					bcxz -= bado;
				} else {
					bcxz += bado;
				}
			} else {
				if (bcxz != 0) {
					bcxz = 0;
				}
			}
		}
		var kcxz = (cameraFollowYaw[cim] - 180 + bcxz);
		camxz = kcxz;
		camx = (car[cim].x - (90 * msin(kcxz))); //80, distance the default camera angle is from the car
		camz = (car[cim].z + (90 * mcos(kcxz))); //80
		camy = (car[cim].y + 25);
	}
	if (camode == 1) {
		if (!high) {
			if (!vert) {
				adv += (0.2 * physicsMultiplier);
			} else {
				adv -= (0.2 * physicsMultiplier);
			}
			if (adv > 90) {
				vert = true;
			}
			if (adv < -50) {
				vert = false;
			}
		} else {
			adv -= (1.4 * physicsMultiplier);
			if (adv < 61.7) {
				adv = 61.7;
			}
		}
		var amp = (50 + adv);
		if (high) {
			if (amp < 130) {
				amp = 130;
			}
		}
		if (amp < 100) {
			amp = 100;
		}
		camy = (car[cim].y + adv);
		if (camy < 5) {
			vert = false;
		}
		camx = car[cim].x + (amp * mcos(vxz));
		camz = car[cim].z + (amp * msin(vxz));
		if (!high) {
			vxz -= (2 * physicsMultiplier);
		} else {
			vxz -= (4 * physicsMultiplier);
		}
		var ad = 0;
		var ty = camy;
		if (ty < 0) {
			ty = 0;
		}
		if ((car[cim].y - ty) < 0) {
			ad = -180;
		}
		var max = Math.sqrt((((car[cim].z - camz) * (car[cim].z - camz)) + ((car[cim].x - camx) * (car[cim].x - camx))));
		var rzy =  - (90 + ad - (Math.atan((max / (car[cim].y - ty))) / 0.017453292519943295));
		camxz =  - (-vxz + 90);
		if (high) {
			rzy -= ronf;
			ronf += 0.2;
			if (ronf > 15) {
				ronf = 15;
			}
		}
		camzy += ((rzy - camzy) / 10);
	}
	if (camode == 2) {
		if (td) {
			var sidn = 1;
			if (Math.random() > Math.random()) {
				sidn = -1;
			}
			camy = (car[cim].y + 10 + (160 * Math.random()));
			camx = (car[cim].x + (40 * sidn * mcos(velocityYaw[cim])) - (500 * msin(velocityYaw[cim])));
			camz = (car[cim].z + (40 * sidn * msin(velocityYaw[cim])) + (500 * mcos(velocityYaw[cim])));
			td = false;
		}
		var ad = 0;
		if ((car[cim].x - camx) > 0) {
			ad = 180;
		}
		var rxz =  - (90 + ad + (Math.atan(((car[cim].z - camz) /  - (car[cim].x - camx))) / 0.017453292519943295));
		ad = 0;
		if ((car[cim].y - camy) < 0) {
			ad = -180;
		}
		var max = Math.sqrt((((car[cim].z - camz) * (car[cim].z - camz)) + ((car[cim].x - camx) * (car[cim].x - camx))));
		var rzy =  - (90 + ad - (Math.atan((max / (car[cim].y - camy))) / 0.017453292519943295));
		while (rxz < 0) {
			rxz += 360;
		}
		while (rxz > 360) {
			rxz -= 360;
		}
		camxz = rxz;
		camzy += ((rzy - camzy) / 5);
		if (Math.sqrt((((car[cim].z - camz) * (car[cim].z - camz)) + ((car[cim].x - camx) * (car[cim].x - camx)) + ((car[cim].y - camy) * (car[cim].y - camy)))) > 700) {
			td = true;
		}
	}
	if (camode == 3) {
		var trnx = (((car[cim].x * (30 - htrns)) + (car[cim2].x * htrns)) / 30);
		var trny = (((car[cim].y * (30 - htrns)) + (car[cim2].y * htrns)) / 30);
		var trnz = (((car[cim].z * (30 - htrns)) + (car[cim2].z * htrns)) / 30);
		if (!vert) {
			adv += (0.2 * physicsMultiplier);
		} else {
			adv -= (0.2 * physicsMultiplier);
		}
		if (adv > 90) {
			vert = true;
		}
		if (adv < -50) {
			vert = false;
		}
		var amp = (50 + adv);
		if (amp < 100) {
			amp = 100;
		}
		camy = (trny + adv);
		if (camy < 5) {
			vert = false;
		}
		camx = trnx + (amp * mcos(vxz));
		camz = trnz + (amp * msin(vxz));
		vxz -= (2 * physicsMultiplier);
		var ad = 0;
		var ty = camy;
		if (ty < 0) {
			ty = 0;
		}
		if ((trny - ty) < 0) {
			ad = -180;
		}
		var max = Math.sqrt((((trnz - camz) * (trnz - camz)) + ((trnx - camx) * (trnx - camx))));
		var rzy =  - (90 + ad - (Math.atan((max / (trny - ty))) / 0.017453292519943295));
		camxz =  - (-vxz + 90);
		camzy += ((rzy - camzy) / 10);
	}
	if (camode == 4) {
		//carzy = car[0].zy;
							//while (carzy > 360) {
								//carzy -= 360;
							//}
							//while (carzy < 360) {
								//carzy += 360;
							//}
							
							//console.log(pzyr + "," + pxyr);
		campzy = pzy[0];
		while (campzy > 270) {
			campzy -= 360;
		}
			camzy = 10; //getthecamera
			campzy = 25;
			//camxz
			//console.log(pzy[0]);
		var bado = (2 + (Math.abs(bcxz) / 4));
		if (bado > 20) {
			bado = 20;
		}
		bado *= physicsMultiplier;
		if (lookback != 0) {
			if ((!lbR) && (lbL)) {
					bcxz += 6;
				
			}
			if ((lbR) && (!lbL)) {
					bcxz -= 6;
			}
		}
		if ((lbR) && (lbL)) {
			lbR = false;
			lbL = false;
			console.log("reset!");
			bcxz = 0;
		}
			
		var kcxz = (cameraFollowYaw[cim] - 180 + bcxz);
		camxz = kcxz;
		camx = (car[cim].x - (80 * msin(kcxz)));
		camy = (car[cim].y + 25);
		camz = (car[cim].z + (80 * mcos(kcxz)));
	}
	
	if (camode == 5) {
		//car[0].y = 100;
		//gravity = 0;

		//carzy = car[0].zy;
							//while (carzy > 360) {
								//carzy -= 360;
							//}
							//while (carzy < 360) {
								//carzy += 360;
							//}
							
							//console.log(pzyr + "," + pxyr);
		campzy = pzy[0];
		while (campzy > 270) {
			campzy -= 360;
		}
			camzy = (10 + rel2); //getthecamera
			campzy = 25;
			//camxz
			//console.log(pzy[0]);
		var bado = (2 + (Math.abs(bcxz) / 4));
		if (bado > 20) {
			bado = 20;
		}
		bado *= physicsMultiplier;
		if (lookback != 0) {
			if ((!lbR) && (lbL)) {
					bcxz -= 6;
				
			}
			if ((lbR) && (!lbL)) {
					bcxz += 6;
			}
		}
		if ((lbR) && (lbL)) {
			lbR = false;
			lbL = false;
			console.log("reset!");
			bcxz = 0;
		}
			
		var kcxz = (cameraFollowYaw[cim] - 180 + bcxz);
		camxz = kcxz;
		camx = (car[cim].x - (80 * msin(kcxz)));
		camy = (car[cim].y + 25 + rel1);
		camz = (car[cim].z + (80 * mcos(kcxz)));
		
		if (u[1].up) {
			rel1+=1;
		}
		if (u[1].down) {
			rel1-=1;
		}
		if (u[1].left) {
			rel2-=1;
		}
		if (u[1].right) {
			rel2+=1;
		}
	}
		
	// Apply Pitch and Yaw to both matrices
	mat4.rotate(cmat, cmat, (camzy * (Math.PI / 180)), [1, 0, 0]);
	mat4.rotate(cmat, cmat, (camxz * (Math.PI / 180)), [0, 1, 0]);

	mat4.rotate(window.skyCmat, window.skyCmat, (camzy * (Math.PI / 180)), [1, 0, 0]);
	mat4.rotate(window.skyCmat, window.skyCmat, (camxz * (Math.PI / 180)), [0, 1, 0]);

	// Lock the V-Shape Sky to the camera's position
	skydom.x = camx;
	skydom.y = camy; 
	skydom.z = camz;
	skydom.mat = mat4.create(); 
	
	// Rotate the skybox to perfectly cancel out the camera's Yaw (camxz). 
	// This locks the flat face of the 'V' perfectly parallel to your screen!
	//mat4.rotate(skydom.mat, skydom.mat, (-camxz * (Math.PI / 180)), [0, -1, 0]); //this seenms redundant in render()?

	mat4.rotate(cmat, cmat, (camzy * (Math.PI / 180)), [1, 0, 0]);
	updateframe = true;
}
var csxz = 0, cszy = 0;
var carup = 0;
var carmy = 100;
var carms = 0;
var flyout = 1;
var nextc = 0;
function newsmoke() {
	return {
		x: 0,
		y: 0,
		z: 0,
		sx: 0,
		sy: 0,
		rot: 0,
		rota: 0,
		mat: null
	};
}
var smoke = [];
for (var i = 0; i < 9; i++) {
	smoke[i] = newsmoke();
	smoke[i].rot = (360 * Math.random());
	smoke[i].rota = (1 + (3 * Math.random()));
	if (Math.random() > Math.random()) {
		smoke[i].rota *= -1;
	}
	smoke[i].x = (60 - 120 * Math.random());
	smoke[i].y = (3 + (52 * Math.random()));
	smoke[i].sx = (0.05 + (Math.random() * 0.3));
	if (Math.random() > Math.random()) {
		smoke[i].sx *= -1;
	}
	smoke[i].sy = (0.1 + (Math.random() * 0.4));
	if (Math.random() > Math.random()) {
		smoke[i].sy *= -1;
	}
}
function carselect() {
	var fieldOfView = ((55 * Math.PI) / 180);
	var aspect = (canw / canh);
	//var zNear = 4.0;
	//var zFar = 7000;
	var zNear = 4.0; 
	var zFar = 100000.0;
	cmat = mat4.create();
	mat4.perspective(cmat, fieldOfView, aspect, zNear, zFar);
	camx = 0;
	camy = 8;
	camz = 0;
	camxz = 0;
	camzy = 10;
	bg3D.x = 0;
	bg3D.y = -10;
	bg3D.z = -99;
	bg3D.mat = mat4.create();
	mat4.rotate(bg3D.mat, bg3D.mat, (camzy * (Math.PI / 180)), [-1, 0, 0]);
	if (carSelectSmoke) {
		for (var i = 0; i < 9; i++) {
			smoke[i].mat = mat4.create();
			smoke[i].x += smoke[i].sx;
			if ((smoke[i].sx < 0) && (smoke[i].x < -60)) {
				smoke[i].sx = (0.05 + (Math.random() * 0.3));
				smoke[i].rota = (1 + (3 * Math.random()));
				if (Math.random() > Math.random()) {
					smoke[i].rota *= -1;
				}
			}
			if ((smoke[i].sx > 0) && (smoke[i].x > 60)) {
				smoke[i].sx =  - (0.05 + (Math.random() * 0.3));
				smoke[i].rota = (1 + (3 * Math.random()));
				if (Math.random() > Math.random()) {
					smoke[i].rota *= -1;
				}
			}
			smoke[i].y += smoke[i].sy;
			if ((smoke[i].sy < 0) && (smoke[i].y < 3)) {
				smoke[i].sy = (0.1 + (Math.random() * 0.4));
				smoke[i].rota = (1 + (3 * Math.random()));
				if (Math.random() > Math.random()) {
					smoke[i].rota *= -1;
				}
			}
			if ((smoke[i].sy > 0) && (smoke[i].y > 55)) {
				smoke[i].sy =  - (0.1 + (Math.random() * 0.4));
				smoke[i].rota = (1 + (3 * Math.random()));
				if (Math.random() > Math.random()) {
					smoke[i].rota *= -1;
				}
			}
			smoke[i].z = -99;
			for (var k = 0; k < 3; k++) {
				smoke[i].mat[k] = (bg3D.mat[k] * 4);
				smoke[i].mat[(k + 4)] = (bg3D.mat[(k + 4)] * 4);
				smoke[i].mat[(k + 8)] = (bg3D.mat[(k + 8)] * 4);
			}
			mat4.rotate(smoke[i].mat, smoke[i].mat, (smoke[i].rot * (Math.PI / 180)), [0, 0, 1]);
			smoke[i].rot += smoke[i].rota;
			if (smoke[i].rot > 360) {
				smoke[i].rot -= 360;
			}
			if (smoke[i].rot < 0) {
				smoke[i].rot += 360;
			}
		}
	} else {
		for (var i = 0; i < 9; i++) {
			smoke[i].mat = mat4.create();
			smoke[i].x += smoke[i].sx;
		}
	}
	if (flyout == 0) {
		if (carup >= 1) {
			if (carup == 1) {
				carmy += (0.7 + ((11 - carmy) / 31));
				if (carmy > 10) {
					carmy = 10;
					carup = 2;
				}
			}
			if (carup >= 2) {
				carup++;
				if (carup == 110) {
					carup = 0;
				}
			}
		} else {
			if (carup == 0) {
				carmy -= (0.2 + ((11 - carmy) / 31));
				if (carmy < -21) {
					carmy = -21;
					carup = -1;
				}
			}
			if (carup <= -1) {
				carup--;
				if (carup == -50) {
					/*carup = 1;*/
					carup = 0; /* this makes the car select not levitate the car after a second or 2 */
				}
			}
		}
	} else {
		if (flyout == 1) {
			if (instantCarSelect) carmy = -22; /* instantly makes the old car go to the top of the screen */
			cszy = 0;
			carms += 0.5;
			if (carms > 10) {
				camrs = 10;
			}
			carmy -= carms;
			if (carmy < -21) {
				carmy = -21;
				carup = -30;
				flyout = 0;
			}
		}
		if (flyout == 2) { /* before next car is shown animation? */
			carmy += 7;
			if (instantCarSelect) carmy = 101; /* brings a car to the top of the screen, satifying nextc immediately */
			if (nextc == 1) {
				cszy += 20;
			}
			if (nextc == -1) {
				cszy -= 20;
			}
			if (carmy > 100) {
				if (nextc == 1) {
					sel[0]++;
					if (sel[0] == 19) {
						sel[0] = 0;
					}
				}
				if (nextc == -1) {
					sel[0]--;
					if (sel[0] == -1) {
						sel[0] = 18;
					}
				}
				flyout = 1;
				carms = 0;
				carmy = 100;
			}
		}
	}
	carobj[sel[0]].x = 0;
	var cg = carobj[sel[0]].customGrat !== undefined ? carobj[sel[0]].customGrat : (wly[sel[0]][1] + (1.5 * wlh[sel[0]][1]));
	carobj[sel[0]].y = cg + carmy;
	carobj[sel[0]].z = -98;
	carobj[sel[0]].ont = 0;
	csxz -= 4.5 * tpsScale; // car select rotation speed
	if (csxz < 0) csxz += 360;
	if (csxz > 360) csxz -= 360;
	var xmt = [1, 0, 0];
	var ymt = [0, 1, 0];
	var zmt = [0, 0, 1];
	rotomat(ymt, zmt, cszy);
	rotomat(xmt, zmt, csxz);
	carobj[sel[0]].mat[0] = xmt[0];
	carobj[sel[0]].mat[1] = ymt[0];
	carobj[sel[0]].mat[2] = zmt[0];
	carobj[sel[0]].mat[4] = xmt[1];
	carobj[sel[0]].mat[5] = ymt[1];
	carobj[sel[0]].mat[6] = zmt[1];
	carobj[sel[0]].mat[8] = xmt[2];
	carobj[sel[0]].mat[9] = ymt[2];
	carobj[sel[0]].mat[10] = zmt[2];
	updateMenuWheels(sel[0]);
	var cat = 0.5;
	if (Math.abs(carobj[sel[0]].mat[9]) > Math.abs(carobj[sel[0]].mat[1])) {
		cat = 0.4;
	}
	if (Math.abs(carobj[sel[0]].mat[5]) < cat) {
		if (Math.abs(carobj[sel[0]].mat[9]) > Math.abs(carobj[sel[0]].mat[1])) {
			shad[sel[0]].ont = 2;
			shad[sel[0]].x = carobj[sel[0]].x;
			shad[sel[0]].z = carobj[sel[0]].z;
			shad[sel[0]].mat[0] = carobj[sel[0]].mat[0];
			shad[sel[0]].mat[2] = carobj[sel[0]].mat[2];
			shad[sel[0]].mat[4] = carobj[sel[0]].mat[8];
			shad[sel[0]].mat[6] = carobj[sel[0]].mat[10];
			shad[sel[0]].mat[8] = -carobj[sel[0]].mat[4];
			shad[sel[0]].mat[10] = -carobj[sel[0]].mat[6];
		} else {
			shad[sel[0]].ont = 1;
			shad[sel[0]].x = (carobj[sel[0]].x - (shadadj[sel[0]] * carobj[sel[0]].mat[8]));
			shad[sel[0]].z = (carobj[sel[0]].z - (shadadj[sel[0]] * carobj[sel[0]].mat[10]));
			shad[sel[0]].mat[0] = carobj[sel[0]].mat[8];
			shad[sel[0]].mat[2] = carobj[sel[0]].mat[10];
			shad[sel[0]].mat[4] = carobj[sel[0]].mat[0];
			shad[sel[0]].mat[6] = carobj[sel[0]].mat[2];
			shad[sel[0]].mat[8] = -carobj[sel[0]].mat[4];
			shad[sel[0]].mat[10] = -carobj[sel[0]].mat[6];
		}
	} else {
		shad[sel[0]].ont = 0;
		shad[sel[0]].x = (carobj[sel[0]].x - (shadadj[sel[0]] * carobj[sel[0]].mat[8]));
		shad[sel[0]].z = (carobj[sel[0]].z - (shadadj[sel[0]] * carobj[sel[0]].mat[10]));
		shad[sel[0]].mat[0] = carobj[sel[0]].mat[8];
		shad[sel[0]].mat[2] = carobj[sel[0]].mat[10];
		shad[sel[0]].mat[4] = carobj[sel[0]].mat[4];
		shad[sel[0]].mat[6] = carobj[sel[0]].mat[6];
		shad[sel[0]].mat[8] = carobj[sel[0]].mat[0];
		shad[sel[0]].mat[10] = carobj[sel[0]].mat[2];
	}
	shad[sel[0]].mat[1] = 0;
	shad[sel[0]].mat[5] = 1;
	shad[sel[0]].mat[9] = 0;
	shad[sel[0]].y = -21;
	mat4.rotate(cmat, cmat, (camzy * (Math.PI / 180)), [1, 0, 0]);
	drawcarselect();
	updateframe = true;
}
var hit = 4500, ptr = 0, ptcnt = -10, nrnd = 0;
var trx = 0, trz = 0, atrx = 0, atrz = 0;
var fallen = 0;
function stageselect() {
	var fieldOfView = ((55 * Math.PI) / 180);
	var aspect = (canw / canh);
	var zNear = 4.0;
	var zFar = 7000;
	cmat = mat4.create();
	mat4.perspective(cmat, fieldOfView, aspect, zNear, zFar);
	camy = (hit + 100);
	camx = (trx - (1700 * msin(camxz)));
	camz = (trz + (1700 * mcos(camxz)));
	if (hit > 500) {
		if (hit == 4500) {
			ptr = 0;
			nrnd = 0;
			ptcnt = 0;
			camzy = 67;
			atrx = ((cp.x[0] - trx) / 116);
			atrz = ((cp.z[0] - trz) / 116);
		}
		hit -= fallen;
		fallen += 0.7;
		trx += atrx;
		trz += atrz;
		if (hit < 1760) {
			camzy -= 2;
		}
		if (fallen > 50) {
			fallen = 50;
		}
		if (hit <= 500) {
			hit = 500;
			fallen = 0;
		}
		vxz += 3 * tpsScale;
	} else {
		vxz += tpsScale;
		trx -= ((trx - cp.x[ptr]) / 10);
		trz -= ((trz - cp.z[ptr]) / 10);
		if (ptcnt == 10) {
			ptr++;
			if (ptr == cp.n) {
				ptr = 0;
				nrnd++;
			}
			ptcnt = 0;
		} else {
			ptcnt++;
		}
	}
	if (vxz > 360) {
		vxz -= 360;
	}
	camxz = vxz;
	for (var i = 0; i < nf; i++) {
		mat4.rotate(obo[fi[i]].mat, obo[fi[i]].mat, (11 * physicsMultiplier * (Math.PI / 180)), [0, 0, 1]);
	}
	fixdisk.ont++;
	if (fixdisk.ont == 5) {
		fixdisk.ont = 0;
	}
	chkflk++;
	if (chkflk >= 5) {
		chkflk = 0;
	}
	bgst.mat = mat4.create();
	mat4.rotate(bgst.mat, bgst.mat, (camxz * (Math.PI / 180)), [0, -1, 0]);
	mat4.rotate(bgst.mat, bgst.mat, (camzy * (Math.PI / 180)), [-1, 0, 0]);
	bgst.mat[0] *= (aspect * 0.5625);
	bgst.mat[1] *= (aspect * 0.5625);
	bgst.mat[2] *= (aspect * 0.5625);
	bgst.x = (camx - (106 * bgst.mat[8]));
	bgst.y = (camy - (106 * bgst.mat[9]));
	bgst.z = (camz - (106 * bgst.mat[10]));
	mat4.rotate(cmat, cmat, (camzy * (Math.PI / 180)), [1, 0, 0]);
	mat4.rotate(cmat, cmat, (camxz * (Math.PI / 180)), [0, 1, 0]);
	drawstageselect();
	updateframe = true;
}
function unlockedcar() {
	if (fredo == 76) {
		var fieldOfView = ((55 * Math.PI) / 180);
		var aspect = (canw / canh);
		var zNear = 4.0;
		var zFar = 7000;
		cmat = mat4.create();
		mat4.perspective(cmat, fieldOfView, aspect, zNear, zFar);
		camx = 0;
		camy = 0;
		camz = 0;
		camxz = 0;
		camzy = 0;
		carobj[sel[0]].x = 0;
		var cg = carobj[sel[0]].customGrat !== undefined ? carobj[sel[0]].customGrat : (wly[sel[0]][1] + (1.5 * wlh[sel[0]][1]));
		carobj[sel[0]].y = cg - 17;
		carobj[sel[0]].z = -80;
		carobj[sel[0]].ont = 0;
		csxz += 2;
		if (csxz > 360) {
			csxz -= 360;
		}
		cszy = carmy;
		if (carup) {
			carmy++;
			if (carmy > 20) {
				carmy = 20;
			}
		} else {
			carmy--;
			if (carmy < -20) {
				carmy = -20;
			}
		}
		carms--;
		if (carms == 0) {
			if (carup == 0) {
				carup = 1;
			} else {
				carup = 0;
			}
			carms = 100;
		}
		var xmt = [1, 0, 0];
		var ymt = [0, 1, 0];
		var zmt = [0, 0, 1];
		rotomat(ymt, zmt, cszy);
		rotomat(xmt, zmt, csxz);
		carobj[sel[0]].mat[0] = xmt[0];
		carobj[sel[0]].mat[1] = ymt[0];
		carobj[sel[0]].mat[2] = zmt[0];
		carobj[sel[0]].mat[4] = xmt[1];
		carobj[sel[0]].mat[5] = ymt[1];
		carobj[sel[0]].mat[6] = zmt[1];
		carobj[sel[0]].mat[8] = xmt[2];
		carobj[sel[0]].mat[9] = ymt[2];
		carobj[sel[0]].mat[10] = zmt[2];
		updateMenuWheels(sel[0]);
		bgst.mat = mat4.create();
		mat4.rotate(bgst.mat, bgst.mat, (camxz * (Math.PI / 180)), [0, -1, 0]);
		mat4.rotate(bgst.mat, bgst.mat, (camzy * (Math.PI / 180)), [-1, 0, 0]);
		bgst.mat[0] *= (aspect * 0.5625);
		bgst.mat[1] *= (aspect * 0.5625);
		bgst.mat[2] *= (aspect * 0.5625);
		bgst.x = 0;
		bgst.y = 0;
		bgst.z = -90;
		mat4.rotate(cmat, cmat, (camzy * (Math.PI / 180)), [1, 0, 0]);
		mat4.rotate(cmat, cmat, (camxz * (Math.PI / 180)), [0, 1, 0]);
		updateframe = true;
	}
}

var _cmatScenery = mat4.create();
var _cmatStage = mat4.create();
var _lightProj = mat4.create();
var _sunView = mat4.create();
var _lightSpaceNear = mat4.create();
var _lightSpaceFar = mat4.create();
var _sunEye = [0, 0, 0];
var _sunTarget = [0, 0, 0];

function drawShadowCasters(alphaPass, area, tX, tZ) {
	for (var i = 0; i < nb; i++) {
		var obj = build[obo[i].typ];
		var reach = (area / Math.max(0.2, Math.abs(lvy) / (Math.hypot(lvx, lvy, lvz) || 1.0))) + 300.0 + (obj.colrad || 100);
		if (Math.abs(obo[i].x - tX) > reach || Math.abs(obo[i].z - tZ) > reach) continue;
		var ix = lerp(obo[i].px !== undefined ? obo[i].px : obo[i].x, obo[i].x, alphaPass);
		var iy = lerp(obo[i].py !== undefined ? obo[i].py : obo[i].y, obo[i].y, alphaPass);
		var iz = lerp(obo[i].pz !== undefined ? obo[i].pz : obo[i].z, obo[i].z, alphaPass);
		var imat = lerpMat(obo[i].pmat, obo[i].mat, alphaPass);
		drawrad3D(obj, ix, iy, iz, imat);
	}
	for (var c = 0; c < ncars; c++) {
		var cObj = carobj[car[c].typ];
		var cReach = area + (cObj.colrad || 30);
		if (Math.abs(car[c].x - tX) > cReach || Math.abs(car[c].z - tZ) > cReach) continue;
		var ix = lerp(car[c].px !== undefined ? car[c].px : car[c].x, car[c].x, alphaPass);
		var iy = lerp(car[c].py !== undefined ? car[c].py : car[c].y, car[c].y, alphaPass);
		var iz = lerp(car[c].pz !== undefined ? car[c].pz : car[c].z, car[c].z, alphaPass);
		var imat = lerpMat(car[c].pmat, car[c].mat, alphaPass);
		drawrad3D(cObj, ix, iy, iz, imat);

		if (cObj.visualWheels) {
			for (var w = 0; w < cObj.visualWheels.length; w++) {
				var vw = cObj.visualWheels[w];
				if (!car[c].whl || !car[c].whl.legacyWheels || !car[c].whl.legacyWheels[w]) continue;
				var lW = car[c].whl.legacyWheels[w];
				var wix = lerp(lW.px !== undefined ? lW.px : lW.x, lW.x, alphaPass);
				var wiy = lerp(lW.py !== undefined ? lW.py : lW.y, lW.y, alphaPass);
				var wiz = lerp(lW.pz !== undefined ? lW.pz : lW.z, lW.z, alphaPass);
				var wimat = lerpMat(lW.pmat, lW.mat, alphaPass);
				drawrad3D(vw.mesh, wix, wiy, wiz, wimat);
			}
		} else if (car[c].whl) {
			for (var w = 0; w < car[c].whl.length; w++) {
				var k = (w >= 2) ? 1 : 0;
				var wh = car[c].whl[w];
				var wix = lerp(wh.px !== undefined ? wh.px : wh.x, wh.x, alphaPass);
				var wiy = lerp(wh.py !== undefined ? wh.py : wh.y, wh.y, alphaPass);
				var wiz = lerp(wh.pz !== undefined ? wh.pz : wh.z, wh.z, alphaPass);
				var wimat = lerpMat(wh.pmat, wh.mat, alphaPass);
				drawrad3D(tired[car[c].typ][k], wix, wiy, wiz, wimat);
			}
		}
	}
}

function bakeCascade(fbo, area, outMatrixArray, alphaPass) {
	mat4.ortho(_lightProj, -area, area, -area, area, 1.0, 3000.0);

	var tX = car[0] ? car[0].x : camx;
	var tY = car[0] ? car[0].y : camy;
	var tZ = car[0] ? car[0].z : camz;
	var lLen = Math.sqrt(lvx * lvx + lvy * lvy + lvz * lvz) || 1.0;
	var nlx = lvx / lLen, nly = lvy / lLen, nlz = lvz / lLen;
	var safeUpVec = Math.abs(nly) > 0.99 ? [0, 0, -1] : [0, 1, 0];
	_sunEye[0] = tX + nlx * 1500; _sunEye[1] = tY + nly * 1500; _sunEye[2] = tZ + nlz * 1500;
	_sunTarget[0] = tX; _sunTarget[1] = tY; _sunTarget[2] = tZ;
	mat4.lookAt(_sunView, _sunEye, _sunTarget, safeUpVec);

	var texelSize = (area * 2.0) / window.shadowResolution;
	_sunView[12] = Math.round(_sunView[12] / texelSize) * texelSize;
	_sunView[13] = Math.round(_sunView[13] / texelSize) * texelSize;

	window.activeLightViewMatrix = _sunView;
	mat4.multiply(outMatrixArray, _lightProj, _sunView);
	cmat = _lightProj;

	gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
	gl.viewport(0, 0, window.shadowResolution, window.shadowResolution);
	gl.clearColor(1.0, 1.0, 1.0, 1.0);
	gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
	drawShadowCasters(alphaPass, area, tX, tZ);
}

function render() {
	var alpha = physicsAccumulator / PHYSICS_TICK_MS;
	if (!window.smoothRendering) alpha = 1.0; 
	if (alpha > 1.0) alpha = 1.0;
	if (alpha < 0.0) alpha = 0.0;
	
	// --- FIX: Force FOV back to normal 55 in menus! ---
	var targetFov = window.globalFieldOfView || ((FOV * Math.PI) / 180);
	if (typeof gameState !== 'undefined' && (gameState < 7 || gameState > 10)) {
		targetFov = (55 * Math.PI) / 180; // Menus are ALWAYS 55 degrees!
		window.globalFieldOfView = targetFov;
	}

	var bCamX = camx, bCamY = camy, bCamZ = camz;
	
	camx = lerp(pcamx, bCamX, alpha);
	camy = lerp(pcamy, bCamY, alpha);
	camz = lerp(pcamz, bCamZ, alpha);
	var iCamXZ = lerpAngle(pcamxz, camxz, alpha);
	var iCamZY = lerpAngle(pcamzy, camzy, alpha);
	var iFov = lerp(pFieldOfView, targetFov, alpha);

	var aspect = (canw / canh);
	var zNear = 4.0;

	// 1. SCENERY MATRIX (Massive Render Distance for Backgrounds)
	var cmatScenery = _cmatScenery;
	mat4.perspective(cmatScenery, iFov, aspect, zNear, 150000.0);
	mat4.rotate(cmatScenery, cmatScenery, (iCamZY * (Math.PI / 180)), [1, 0, 0]);
	mat4.rotate(cmatScenery, cmatScenery, (iCamXZ * (Math.PI / 180)), [0, 1, 0]);

	// 2. STAGE MATRIX (Dynamic Performance Cutoff for Track & Cars)
	var cmatStage = _cmatStage;
	var dynamicZFar = Math.max(500, fogdist + 500);
	mat4.perspective(cmatStage, iFov, aspect, zNear, dynamicZFar);
	mat4.rotate(cmatStage, cmatStage, (iCamZY * (Math.PI / 180)), [1, 0, 0]);
	mat4.rotate(cmatStage, cmatStage, (iCamXZ * (Math.PI / 180)), [0, 1, 0]);
	// This ensures Stage Select, Car Select, and the Post-Game screens 
	// all safely use the 100% interpolated smooth camera matrix!
	cmat = cmatStage; 

	skydom.x = camx;
	skydom.y = camy;
	skydom.z = camz;
	if (!skydom.mat) skydom.mat = mat4.create();
	else mat4.identity(skydom.mat);
	mat4.rotate(skydom.mat, skydom.mat, ((180 - iCamXZ) * (Math.PI / 180)), [0, 1, 0]);

	// --- UNIVERSAL CAMERA TRACKING ---
	// This locks the infinite base floor's X and Z to the camera across all game screens!
	if (window.proceduralBaseFloor) {
		window.proceduralBaseFloor.x = camx;
		window.proceduralBaseFloor.y = 0;
		window.proceduralBaseFloor.z = camz;
		if (!window.proceduralBaseFloor.mat) window.proceduralBaseFloor.mat = mat4.create();
		else mat4.identity(window.proceduralBaseFloor.mat);
	}
	// ---------------------------------

	if (gameState == 7 || gameState == 8 || gameState == 9 || gameState == 10) {
		// --- 1. RAYCAST SHADOW BAKE PASS ---
		// --- 1. RAYCAST SHADOW BAKE PASS (CASCADES) ---
		// --- 1. RAYCAST SHADOW BAKE PASS (CASCADES) ---
		if (window.useRaycastShadows) {
			initShadows();
			window.isShadowPass = true;
			gl.disable(gl.CULL_FACE);

			window.uLightSpaceMatrixNear = _lightSpaceNear;
			bakeCascade(window.shadowFBONear, window.shadowAreaNear || 120.0, window.uLightSpaceMatrixNear, alpha);

			window.uLightSpaceMatrixFar = _lightSpaceFar;
			bakeCascade(window.shadowFBOFar, window.shadowAreaFar || 800.0, window.uLightSpaceMatrixFar, alpha);

			window.isShadowPass = false;
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			gl.viewport(0, 0, canw, canh);
			window.shadowsDirty = true;
		}
		// ------------------------------------
		gl.clearColor(0.0, 0.0, 0.0, 1.0);
		gl.clearDepth(1.0);
		gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
		
		// --- RENDER INFINITE SCENERY ---
		cmat = cmatScenery; // Tell drawrad3D to use the massive render distance!
		
		gl.disable(gl.DEPTH_TEST);
		drawrad3D(skydom); 
		if (window.proceduralBaseFloor && window.proceduralBaseFloor.loaded) drawrad3D(window.proceduralBaseFloor);
		//drawrad3D(ground); 
		if (window.proceduralMountains && window.proceduralMountains.loaded) drawrad3D(window.proceduralMountains);
		if (window.proceduralClouds && window.proceduralClouds.loaded) drawrad3D(window.proceduralClouds);
		
		gl.enable(gl.DEPTH_TEST);
		gl.depthFunc(gl.LEQUAL);

		// --- RENDER PERFORMANCE-CAPPED STAGE ---
		cmat = cmatStage; // Instantly swap to the optimized camera!
		
		gl.disable(gl.DEPTH_TEST);
		//drawrad3D(ground);
		
		if (window.groundChunks && window.groundChunks.length > 0) {
			for (var g = 0; g < window.groundChunks.length; g++) {
				var gChunk = window.groundChunks[g];
				var maxGDist = dynamicZFar + gChunk.colrad;
				var gdx = gChunk.cx - camx;
				var gdz = gChunk.cz - camz;
				if (gdx * gdx + gdz * gdz <= maxGDist * maxGDist) {
					drawrad3D(gChunk);
				}
			}
		} else {
			drawrad3D(ground);
		}
		
		gl.enable(gl.DEPTH_TEST);
		
		for (var i = 0; i < nb; i++) {
			var obj = build[obo[i].typ];
			var maxDist = dynamicZFar + (obj.colrad || 150);
			var dx = obo[i].x - camx;
			var dz = obo[i].z - camz;
			if (dx * dx + dz * dz > maxDist * maxDist) continue;
			// --- FIX: NO MORE PROTOTYPE POLLUTION ---
			var forceUnlit = false;
			if (obo[i].iscp && (oncheckpoint + 1) == obo[i].iscp) {
				forceUnlit = true;
			}
			// ----------------------------------------
			
			var ix = lerp(obo[i].px !== undefined ? obo[i].px : obo[i].x, obo[i].x, alpha);
			var iy = lerp(obo[i].py !== undefined ? obo[i].py : obo[i].y, obo[i].y, alpha);
			var iz = lerp(obo[i].pz !== undefined ? obo[i].pz : obo[i].z, obo[i].z, alpha);
			var imat = lerpMat(obo[i].pmat, obo[i].mat, alpha);
			
			obj.isLastCP = (cp.nsp > 0 && i === cp.obn[cp.nsp - 1]);
			drawrad3D(obj, ix, iy, iz, imat, forceUnlit);
			drawDebugCollisions(obj);
		}

		for (var i = 0; i < nspr; i++) {
			if (sprk[i].stat != 0) drawparticle(spark[sprk[i].typ], sprk[i].x, sprk[i].y, sprk[i].z, sprk[i].mat);
		}

		for (var c = 0; c < ncars; c++) {
			if (shad[car[c].typ].intershad) gl.disable(gl.DEPTH_TEST);
			var sObj = shad[car[c].typ];
			var ix = lerp(sObj.px !== undefined ? sObj.px : sObj.x, sObj.x, alpha);
			var iy = lerp(sObj.py !== undefined ? sObj.py : sObj.y, sObj.y, alpha);
			var iz = lerp(sObj.pz !== undefined ? sObj.pz : sObj.z, sObj.z, alpha);
			var imat = lerpMat(sObj.pmat, sObj.mat, alpha);
			if (!window.useRaycastShadows) {
				drawrad3D(sObj, ix, iy, iz, imat);
			}
			if (sObj.intershad) gl.enable(gl.DEPTH_TEST);
		}

		for (var i = 0; i < nchp; i++) drawrad3D(chip[i]);
		
		for (var c = 0; c < ncars; c++) {
			var cObj = carobj[car[c].typ];
			var cWhl = car[c].whl;
			
			// --- RENDER PARTICLES (Before Car) ---
			if (!cObj.visualWheels && cWhl) {
				for (var w = 0; w < cWhl.length; w++) {
					var k = (w >= 2) ? 1 : 0;
					var wh = cWhl[w];
					var ix = lerp(wh.px !== undefined ? wh.px : wh.x, wh.x, alpha);
					var iy = lerp(wh.py !== undefined ? wh.py : wh.y, wh.y, alpha);
					var iz = lerp(wh.pz !== undefined ? wh.pz : wh.z, wh.z, alpha);
					var imat = lerpMat(wh.pmat, wh.mat, alpha);

					if (wh.dist < 250) drawparticle(tiren[car[c].typ][k], ix, iy, iz, imat);
					else drawparticle(tirel[car[c].typ][k], ix, iy, iz, imat);
				}
			}
			
			// --- RENDER CAR BODY ---
			var ix = lerp(car[c].px !== undefined ? car[c].px : car[c].x, car[c].x, alpha);
			var iy = lerp(car[c].py !== undefined ? car[c].py : car[c].y, car[c].y, alpha);
			var iz = lerp(car[c].pz !== undefined ? car[c].pz : car[c].z, car[c].z, alpha);
			var imat = lerpMat(car[c].pmat, car[c].mat, alpha);
			cObj.isBraking = (u[c].down || u[c].handb);
			var savedCarAlpha = cObj.alpha;
if (car[c].fxAlpha) cObj.alpha = car[c].fxAlpha;
drawrad3D(cObj, ix, iy, iz, imat);
cObj.alpha = savedCarAlpha;
			drawDebugCollisions(cObj);
			
			// --- RENDER 3D WHEELS (After Car) ---
			if (cObj.visualWheels && cWhl && cWhl.legacyWheels) {
				for (var w = 0; w < cObj.visualWheels.length; w++) {
					var vw = cObj.visualWheels[w];
					if (!cWhl.legacyWheels[w]) continue; 
					var lW = cWhl.legacyWheels[w];
					
					var wix = lerp(lW.px !== undefined ? lW.px : lW.x, lW.x, alpha);
					var wiy = lerp(lW.py !== undefined ? lW.py : lW.y, lW.y, alpha);
					var wiz = lerp(lW.pz !== undefined ? lW.pz : lW.z, lW.z, alpha);
					var wimat = lerpMat(lW.pmat, lW.mat, alpha);
					drawrad3D(vw.mesh, wix, wiy, wiz, wimat);
				}
			} else if (cWhl) {
				for (var w = 0; w < cWhl.length; w++) {
					var k = (w >= 2) ? 1 : 0;
					var wh = cWhl[w];
					var wix = lerp(wh.px !== undefined ? wh.px : wh.x, wh.x, alpha);
					var wiy = lerp(wh.py !== undefined ? wh.py : wh.y, wh.y, alpha);
					var wiz = lerp(wh.pz !== undefined ? wh.pz : wh.z, wh.z, alpha);
					var wimat = lerpMat(wh.pmat, wh.mat, alpha);
					drawrad3D(tired[car[c].typ][k], wix, wiy, wiz, wimat);
				}
			}
		}
		
		if (onelec) {
			for (var c = 0; c < ncars; c++) {
				if (car[c].fcnt) {
					var ix = lerp(car[c].px !== undefined ? car[c].px : car[c].x, car[c].x, alpha);
					var iy = lerp(car[c].py !== undefined ? car[c].py : car[c].y, car[c].y, alpha);
					var iz = lerp(car[c].pz !== undefined ? car[c].pz : car[c].z, car[c].z, alpha);
					mat4.rotate(elec.mat, elec.mat, (Math.random() * 360 * (Math.PI / 180)), [0, 0, 1]);
					drawrad3D(elec, ix, iy, iz);
				}
			}
		}
		for (var i = 0; i < nf; i++) {
			var ix = lerp(obo[fi[i]].px !== undefined ? obo[fi[i]].px : obo[fi[i]].x, obo[fi[i]].x, alpha);
			var iy = lerp(obo[fi[i]].py !== undefined ? obo[fi[i]].py : obo[fi[i]].y, obo[fi[i]].y, alpha);
			var iz = lerp(obo[fi[i]].pz !== undefined ? obo[fi[i]].pz : obo[fi[i]].z, obo[fi[i]].z, alpha);
			var imat = lerpMat(obo[fi[i]].pmat, obo[fi[i]].mat, alpha);
			drawrad3D(fixdisk, ix, iy, iz, imat);
		}
		for (var i = 0; i < nexp; i++) {
			if (!exp[ewer[i]]) continue;
			if (exp[ewer[i]].ani != -1) {
				explode[exp[ewer[i]].typ].ont = Math.floor(exp[ewer[i]].ani);
				drawrad3D(explode[exp[ewer[i]].typ], exp[ewer[i]].x, exp[ewer[i]].y, exp[ewer[i]].z, exp[ewer[i]].mat);
			}
		}
		for (var k = 0; k < ndst; k++) {
			var i = dwer[k];
			if (dust[i].stg != 0) {
				// Grab the exact procedural puff based on type (tx) and age (ta)
				var pDust = window.proceduralDust[dust[i].tx][Math.floor(dust[i].ta)];
				
				// Draw it directly! 
				drawrad3D(pDust, dust[i].x, dust[i].y, dust[i].z, dust[i].mat);
			}
		}
	} else if (window.shadowsDirty) {
		if (window.shadowFBONear && window.shadowFBOFar) {
			gl.bindFramebuffer(gl.FRAMEBUFFER, window.shadowFBONear);
			gl.clearDepth(1.0);
			gl.clear(gl.DEPTH_BUFFER_BIT);
			gl.bindFramebuffer(gl.FRAMEBUFFER, window.shadowFBOFar);
			gl.clearDepth(1.0);
			gl.clear(gl.DEPTH_BUFFER_BIT);
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		}
		window.shadowsDirty = false;
	}

	if (gameState == 2) {
		gl.clearColor(0.0, 0.0, 0.0, 1.0);
		gl.clearDepth(1.0);
		gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
		gl.disable(gl.DEPTH_TEST);
		drawrad3D(bg3D);
		
		for (var i = 0; i < 9; i++) {
			var ui = i; while (ui >= 3) ui -= 3;
			sprite.texture = stexture[ui];
			var sm = smoke[i];
			var ix = lerp(sm.px !== undefined ? sm.px : sm.x, sm.x, alpha);
			var iy = lerp(sm.py !== undefined ? sm.py : sm.y, sm.y, alpha);
			var iz = lerp(sm.pz !== undefined ? sm.pz : sm.z, sm.z, alpha);
			var imat = lerpMat(sm.pmat, sm.mat, alpha);
			drawrad3D(sprite, ix, iy, iz, imat);
		}
		
		gl.enable(gl.DEPTH_TEST);
		gl.depthFunc(gl.LEQUAL);
		
		var sObj = shad[sel[0]];
		var ix = lerp(sObj.px !== undefined ? sObj.px : sObj.x, sObj.x, alpha);
		var iy = lerp(sObj.py !== undefined ? sObj.py : sObj.y, sObj.y, alpha);
		var iz = lerp(sObj.pz !== undefined ? sObj.pz : sObj.z, sObj.z, alpha);
		var imat = lerpMat(sObj.pmat, sObj.mat, alpha);
		drawrad3D(sObj, ix, iy, iz, imat);

		var cObj = carobj[sel[0]];
		
		// --- RENDER PARTICLES ---
		if (!cObj.visualWheels) {
			for (var w = 0; w < 4; w++) {
				var k = (w >= 2) ? 1 : 0;
				var wh = whl[sel[0]][w];
				var ix = lerp(wh.px !== undefined ? wh.px : wh.x, wh.x, alpha);
				var iy = lerp(wh.py !== undefined ? wh.py : wh.y, wh.y, alpha);
				var iz = lerp(wh.pz !== undefined ? wh.pz : wh.z, wh.z, alpha);
				var imat = lerpMat(wh.pmat, wh.mat, alpha);
				drawparticle(tiren[sel[0]][k], ix, iy, iz, imat);
			}
		}
		
		// --- RENDER CAR BODY ---
		var ix = lerp(cObj.px !== undefined ? cObj.px : cObj.x, cObj.x, alpha);
		var iy = lerp(cObj.py !== undefined ? cObj.py : cObj.y, cObj.y, alpha);
		var iz = lerp(cObj.pz !== undefined ? cObj.pz : cObj.z, cObj.z, alpha);
		var imat = lerpMat(cObj.pmat, cObj.mat, alpha);
		drawrad3D(cObj, ix, iy, iz, imat);
		
		// --- RENDER 3D WHEELS ---
		if (cObj.visualWheels) {
			for (var w = 0; w < cObj.visualWheels.length; w++) {
				var vw = cObj.visualWheels[w];
				if (!whl[sel[0]].legacyWheels || !whl[sel[0]].legacyWheels[w]) continue; 
				var lW = whl[sel[0]].legacyWheels[w];
				
				var wix = lerp(lW.px !== undefined ? lW.px : lW.x, lW.x, alpha);
				var wiy = lerp(lW.py !== undefined ? lW.py : lW.y, lW.y, alpha);
				var wiz = lerp(lW.pz !== undefined ? lW.pz : lW.z, lW.z, alpha);
				var wimat = lerpMat(lW.pmat, lW.mat, alpha);
				drawrad3D(vw.mesh, wix, wiy, wiz, wimat);
			}
		} else {
			for (var w = 0; w < 4; w++) {
				var k = (w >= 2) ? 1 : 0;
				var wh = whl[sel[0]][w];
				var wix = lerp(wh.px !== undefined ? wh.px : wh.x, wh.x, alpha);
				var wiy = lerp(wh.py !== undefined ? wh.py : wh.y, wh.y, alpha);
				var wiz = lerp(wh.pz !== undefined ? wh.pz : wh.z, wh.z, alpha);
				var wimat = lerpMat(wh.pmat, wh.mat, alpha);
				drawrad3D(tired[sel[0]][k], wix, wiy, wiz, wimat);
			}
		}
	}
	
	


	if (gameState == 4) {
		gl.clearColor(0.0, 0.0, 0.0, 1.0);
		gl.clearDepth(1.0);
		gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
		
		cmat = cmatScenery; 
		gl.disable(gl.DEPTH_TEST);
		
		// --- 1. RENDER BACKGROUND ---
		if (useClassicScrollingBackground) {
			// Lazy-Initialize the flat 2D Screen-Space Quad
			if (!bgQuadVBuf) {
				bgQuadVBuf = gl.createBuffer();
				gl.bindBuffer(gl.ARRAY_BUFFER, bgQuadVBuf);
				gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]), gl.STATIC_DRAW);
			}
			if (classicBgLoaded && classicBgTexture) {
				gl.useProgram(programInfo[7].program);
				gl.bindBuffer(gl.ARRAY_BUFFER, bgQuadVBuf);
				gl.vertexAttribPointer(programInfo[7].attribLocations.vertexPosition, 2, gl.FLOAT, false, 0, 0);
				gl.enableVertexAttribArray(programInfo[7].attribLocations.vertexPosition);
				
				gl.activeTexture(gl.TEXTURE0);
				gl.bindTexture(gl.TEXTURE_2D, classicBgTexture);
				gl.uniform1i(programInfo[7].uniformLocations.uSampler, 0);
				
				// --- FRAMERATE-INDEPENDENT SMOOTH SCROLLING ---
				var now = performance.now();
				if (!window.lastBgTime) window.lastBgTime = now;
				var dt = now - window.lastBgTime;
				window.lastBgTime = now;
				
				// Prevent massive speed jumps if you leave the menu and come back later
				if (dt > 100) dt = 16.666; 
				
				// 33.333ms is the baseline for 1 frame in the original 30 FPS logic.
				// By dividing the actual time passed by 33.333, the scrolling speed 
				// stays mathematically identical whether you run at 30, 60, or 240 FPS!
				var timeScale = dt / 33.333;
				
				classicBgScroll += classicBgScrollSpeed * timeScale; 
				
				// Wrap safely in both directions
				if (classicBgScroll > 1.0) classicBgScroll -= 1.0;
				if (classicBgScroll < 0.0) classicBgScroll += 1.0; 
				
				gl.uniform1f(programInfo[7].uniformLocations.uScrollX, classicBgScroll);
				// ----------------------------------------------
				
				// Pass the live environment filters and custom tint
				var sSky = window.stageSky || [255, 255, 255];
				gl.uniform3f(programInfo[7].uniformLocations.uSkyColor, sSky[0]/255, sSky[1]/255, sSky[2]/255);
				gl.uniform3f(programInfo[7].uniformLocations.uSnap, snap[0], snap[1], snap[2]);
				gl.uniform3f(programInfo[7].uniformLocations.uCustomTint, classicBgTint[0], classicBgTint[1], classicBgTint[2]);
				
				// Draw the 2D Quad!
				gl.drawArrays(gl.TRIANGLES, 0, 6);
			}
		} else {
			// Draw standard 3D Procedural Scenery
			drawrad3D(skydom); 
			if (window.proceduralBaseFloor && window.proceduralBaseFloor.loaded) drawrad3D(window.proceduralBaseFloor);
			//drawrad3D(ground); 
			if (window.proceduralMountains && window.proceduralMountains.loaded) drawrad3D(window.proceduralMountains);
			if (window.proceduralClouds && window.proceduralClouds.loaded) drawrad3D(window.proceduralClouds);
		}

		gl.enable(gl.DEPTH_TEST);
		gl.depthFunc(gl.LEQUAL);

		// --- 2. RENDER PERFORMANCE-CAPPED STAGE TRACK ---
		cmat = cmatStage; 

		if (!flkun) {
			for (var i = 0; i < (cp.obi[(cp.n - 1)] + adod); i++) {
				if (!obo[i]) continue;
				var obj = build[obo[i].typ];
				
				
				// --- FIX: NO MORE PROTOTYPE POLLUTION ---
				var forceUnlit = false;
				if (obo[i].iscp) {
					if (Math.round(chkflk) == 0) forceUnlit = true;
				}
				// ----------------------------------------
				var ix = lerp(obo[i].px !== undefined ? obo[i].px : obo[i].x, obo[i].x, alpha);
				var iy = lerp(obo[i].py !== undefined ? obo[i].py : obo[i].y, obo[i].y, alpha);
				var iz = lerp(obo[i].pz !== undefined ? obo[i].pz : obo[i].z, obo[i].z, alpha);
				var imat = lerpMat(obo[i].pmat, obo[i].mat, alpha);
				obj.isLastCP = (cp.nsp > 0 && i === cp.obn[cp.nsp - 1]);
				
				drawrad3D(obj, ix, iy, iz, imat, forceUnlit);
				drawDebugCollisions(obj);
			}
			for (var i = 0; i < nf; i++) {
				var ix = lerp(obo[fi[i]].px !== undefined ? obo[fi[i]].px : obo[fi[i]].x, obo[fi[i]].x, alpha);
				var iy = lerp(obo[fi[i]].py !== undefined ? obo[fi[i]].py : obo[fi[i]].y, obo[fi[i]].y, alpha);
				var iz = lerp(obo[fi[i]].pz !== undefined ? obo[fi[i]].pz : obo[fi[i]].z, obo[fi[i]].z, alpha);
				var imat = lerpMat(obo[fi[i]].pmat, obo[fi[i]].mat, alpha);
				drawrad3D(fixdisk, ix, iy, iz, imat);
			}
		}
	}

	if ((gameState == 12) && (fredo == 76)) {
		gl.clearColor(0.0, 0.0, 0.0, 1.0);
		gl.clearDepth(1.0);
		gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
		
		// --- RENDER INFINITE SCENERY ---
		cmat = cmatScenery; 
		
		gl.disable(gl.DEPTH_TEST);
		drawrad3D(skydom); 
		if (window.proceduralBaseFloor && window.proceduralBaseFloor.loaded) drawrad3D(window.proceduralBaseFloor);
		//drawrad3D(ground); 
		if (window.proceduralMountains && window.proceduralMountains.loaded) drawrad3D(window.proceduralMountains);
		if (window.proceduralClouds && window.proceduralClouds.loaded) drawrad3D(window.proceduralClouds);
		
		gl.enable(gl.DEPTH_TEST);
		gl.depthFunc(gl.LEQUAL);
		// --- RENDER PERFORMANCE-CAPPED CAR ---
		cmat = cmatStage; 

		var cObj = carobj[sel[0]];
		
		// --- RENDER PARTICLES ---
		if (!cObj.visualWheels) {
			for (var w = 0; w < 4; w++) {
				var k = (w >= 2) ? 1 : 0;
				var wh = whl[sel[0]][w];
				var ix = lerp(wh.px !== undefined ? wh.px : wh.x, wh.x, alpha);
				var iy = lerp(wh.py !== undefined ? wh.py : wh.y, wh.y, alpha);
				var iz = lerp(wh.pz !== undefined ? wh.pz : wh.z, wh.z, alpha);
				var imat = lerpMat(wh.pmat, wh.mat, alpha);
				drawparticle(tiren[sel[0]][k], ix, iy, iz, imat);
			}
		}
		
		// --- RENDER CAR BODY ---
		var ix = lerp(cObj.px !== undefined ? cObj.px : cObj.x, cObj.x, alpha);
		var iy = lerp(cObj.py !== undefined ? cObj.py : cObj.y, cObj.y, alpha);
		var iz = lerp(cObj.pz !== undefined ? cObj.pz : cObj.z, cObj.z, alpha);
		var imat = lerpMat(cObj.pmat, cObj.mat, alpha);
		drawrad3D(cObj, ix, iy, iz, imat);
		
		// --- RENDER 3D WHEELS ---
		if (cObj.visualWheels) {
			for (var w = 0; w < cObj.visualWheels.length; w++) {
				var vw = cObj.visualWheels[w];
				if (!whl[sel[0]].legacyWheels || !whl[sel[0]].legacyWheels[w]) continue; 
				var lW = whl[sel[0]].legacyWheels[w];
				
				var wix = lerp(lW.px !== undefined ? lW.px : lW.x, lW.x, alpha);
				var wiy = lerp(lW.py !== undefined ? lW.py : lW.y, lW.y, alpha);
				var wiz = lerp(lW.pz !== undefined ? lW.pz : lW.z, lW.z, alpha);
				var wimat = lerpMat(lW.pmat, lW.mat, alpha);
				drawrad3D(vw.mesh, wix, wiy, wiz, wimat);
			}
		} else {
			for (var w = 0; w < 4; w++) {
				var k = (w >= 2) ? 1 : 0;
				var wh = whl[sel[0]][w];
				var wix = lerp(wh.px !== undefined ? wh.px : wh.x, wh.x, alpha);
				var wiy = lerp(wh.py !== undefined ? wh.py : wh.y, wh.y, alpha);
				var wiz = lerp(wh.pz !== undefined ? wh.pz : wh.z, wh.z, alpha);
				var wimat = lerpMat(wh.pmat, wh.mat, alpha);
				drawrad3D(tired[sel[0]][k], wix, wiy, wiz, wimat);
			}
		}
	}

	camx = bCamX;
	camy = bCamY;
	camz = bCamZ;
}



function newcontrol() {
	return {
		up: false,
		down: false,
		left: false,
		right: false,
		handb: false,
		arrace: false,
		zyinv: false
	};
}
var u = [];
for (var i = 0; i < ncars; i++) {
	u[i] = newcontrol();
}
class CarDefine {
	swits = [[50, 185, 282], [100, 200, 310], [60, 180, 275], [76, 195, 298], [70, 170, 275], [70, 202, 293], [60, 170, 289], [40, 160, 260], [70, 206, 291], [60, 140, 275], [90, 210, 295], [70, 201, 294], [90, 190, 276], [70, 200, 295], [50, 160, 270], [90, 200, 305], [50, 130, 210], [80, 200, 300], [70, 210, 290]];
	acelf = [[11, 5, 3], [14, 7, 5], [10, 5, 3.5], [11, 6, 3.5], [10, 5, 3.5], [12, 6, 3], [7, 9, 4], [9, 7, 3], [11, 5, 3], [8, 4.5, 3], [12, 7, 4], [11.5, 6, 3], [12, 7, 3.5], [11.5, 6.5, 3.5], [9, 5, 3], [13, 7, 4.5], [7.5, 3.5, 3], [11, 7.5, 4], [12, 6, 3.5]];
	handb = [7, 10, 7, 15, 12, 8, 9, 11, 10, 13, 5, 7, 7, 8, 10, 8, 12, 7, 7];
	airs = [1, 1.2, 0.95, 1, 2.2, 1, 0.9, 1.1, 0.8, 0.6, 1, 1.1, 0.9, 1.15, 0.8, 1, 0.3, 1.3, 1];
	airc = [70, 30, 40, 40, 30, 50, 40, 20, 90, 30, 40, 65, 50, 75, 10, 50, 0, 100, 60];
	turn = [6, 9, 5, 7, 8, 7, 5, 7, 5, 4, 9, 7, 7, 7, 4, 6, 5, 7, 6, 0];
	grip = [20, 27, 18, 22, 19, 20, 25, 26, 20, 22, 19, 23, 24, 22.5, 25, 30, 27, 25, 27];
	bounce = [1.2, 1.05, 1.3, 1.15, 1.3, 1.2, 1.15, 1, 1.1, 0.9, 1.2, 1.2, 1.1, 1.15, 0.8, 1.05, 0.8, 1.1, 1.15];
	boundr = [7, 6, 9, 10, 7, 9, 6, 9, 10, 8, 8, 7, 11, 7, 7, 7, 14, 6, 7];
	simag = [0.9, 0.85, 1.05, 0.9, 0.85, 0.9, 1.05, 1.2, 0.9, 1.1, 1, 0.9, 1.05, 0.9, 1.1, 0.9, 1.3, 0.9, 1.15];
	moment = [1.2, 0.75, 1.4, 1, 0.85, 1.25, 1.4, 1.4, 1.3, 1.6, 1.2, 1.3, 1.5, 1.375, 2, 1.2, 3, 1.5, 2];
	comprad = [0.5, 0.4, 0.8, 0.5, 0.4, 0.5, 0.5, 0.5, 0.5, 0.9, 0.5, 0.5, 0.8, 0.5, 1.5, 0.5, 1.2, 0.5, 0.8];
	push = [2, 2, 3, 3, 2, 2, 2, 3, 4, 3, 2, 2, 2, 2, 4, 2, 2, 2, 2];
	revpush = [2, 3, 2, 2, 2, 2, 2, 2, 1, 1, 2, 2, 1, 2, 1, 2, 2, 2, 1];
	lift = [0, 30, 0, 20, 0, 30, 0, 10, 0, 0, 20, 0, 0, 0, 0, 10, 0, 30, 0];
	revlift = [0, 0, 15, 0, 0, 0, 0, 7, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 32];
	powerloss = [2500000, 2500000, 3500000, 2500000, 4000000, 2500000, 3200000, 3700000, 3200000, 3300000, 2750000, 2600000, 5500000, 2750000, 4500000, 3500000, 16700000, 3000000, 5500000];
	flipy = [-50, -60, -92, -44, -60, -57, -54, -120, -60, -140, -77, -82, -57, -82, -85, -28, -100, -63, -127];
	msquash = [7, 4, 7, 2, 8, 4, 6, 14, 4, 7, 3, 4, 8, 4, 10, 3, 20, 3, 8];
	clrad = [3600, 1700, 4700, 3000, 2000, 4500, 3500, 3500, 5000, 8500, 10000, 6000, 15000, 4000, 7000, 10000, 22000, 5500, 5000];
	dammult = [0.75, 0.8, 0.45, 0.8, 0.42, 0.7, 0.72, 0.65, 0.6, 0.5, 0.58, 0.6, 0.41, 0.67, 0.45, 0.61, 0.25, 0.38, 0.52];
	maxmag = [7600, 4200, 7200, 6000, 6000, 15000, 17200, 16000, 17000, 17000, 18000, 19000, 11000, 19000, 10700, 13000, 45000, 5800, 18000];
	dishandle = [0.65, 0.6, 0.55, 0.77, 0.62, 0.9, 0.6, 0.5, 0.72, 0.6, 0.45, 0.95, 0.8, 0.95, 0.4, 0.87, 0.42, 1, 0.95];
	outdam = [0.68, 0.35, 0.80, 0.5, 0.42, 0.76, 0.82, 0.87, 0.76, 0.84, 0.72, 0.78, 0.62, 0.79, 0.95, 0.77, 1, 0.85, 1];
	names = ["Tornado Shark", "Formula 7", "Wow Caninaro", "La Vita Crab", "Nimi", "MAX Revenge", "Lead Oxide", "Tragdor", "Kool Kat", "Ice Cream", "Drifter X", "Shadow Rider", "Sword of Justice", "High Rider", "EL KING", "Mighty Eight", "M A S H E E N", "Radical One", "DR Monstaa"];
	colrdammult = [1, 1, 1, 1, 1, 1, 1, 1, 1, 0.5, 1, 1, 1, 1, 1, 1, 1, 1, 1];
	engrev = [1, 0.85, 1.05, 0.85, 0.9, 1.1, 0.75, 0.8, 1, 0.8, 0.65, 0.9, 0.75, 1.35, 0.7, 1.2, 0.3, 1.4, 0.75];
	constructor() {
		for (var i = 0; i < 19; i++) {
			for (var k = 0; k < 3; k++) {
				this.swits[i][k] = (this.swits[i][k] / 10);
				this.acelf[i][k] = (this.acelf[i][k] / 10);
			}
			this.handb[i] = (this.handb[i] / 10);
			this.airc[i] = (this.airc[i] / 10);
			this.grip[i] = (this.grip[i] / 10);
			this.lift[i] = (this.lift[i] / 10);
			this.revlift[i] = (this.revlift[i] / 10);
			this.flipy[i] =  - (this.flipy[i] / 10);
			this.msquash[i] = (this.msquash[i] / 10);
			this.clrad[i] = (this.clrad[i] / 100);
			this.maxmag[i] = (this.maxmag[i] / 10);
		}
	}
}
var carDefinition = new CarDefine();
class CheckPoints {
	x = [];
	y = [];
	z = [];
	typ = [];
	obi = [];
	pcs = 0;
	nsp = 0;
	n = 0;
	obn = [];
	fx = [];
	fy = [];
	fz = [];
	roted = [];
	special = [];
	fn = 0;
	stage = 16;
	nlaps = 0;
	nfix = 0;
	notb = false;
	name = "hogan rewish";
	pos = [6, 6, 6, 6, 6, 6, 6];
	clear = [0, 0, 0, 0, 0, 0, 0];
	dested = [0, 0, 0, 0, 0, 0, 0];
	magperc = [0, 0, 0, 0, 0, 0, 0];
	wasted = 0;
	haltall = false;
	pcleared = 0;
	insih() {
		this.pos = [6, 6, 6, 6, 6, 6, 6];
		this.clear = [0, 0, 0, 0, 0, 0, 0];
		this.dested = [0, 0, 0, 0, 0, 0, 0];
		this.magperc = [0, 0, 0, 0, 0, 0, 0];
		this.wasted = 0;
		this.haltall = false;
		this.pcleared = 0;
	}
}
var cp = new CheckPoints();
var secar = 0;
function checkstat() {
	if (!cp.haltall) {
		for (var i = 0; i < ncars; i++) {
			cp.magperc[i] = (hitmag[i] / carDefinition.maxmag[car[i].typ]);
			if (cp.magperc[i] > 1) {
				cp.magperc[i] = 1;
			}
			cp.pos[i] = 0;
			if (cp.dested[i] == 0) {
				cp.clear[i] = clear[i];
			} else {
				cp.clear[i] = -1;
			}
		}
		for (var i = 0; i < ncars; i++) {
			for (var j = (i + 1); j < ncars; j++) {
				if (cp.clear[i] != cp.clear[j]) {
					if (cp.clear[i] < cp.clear[j]) {
						cp.pos[i]++;
					} else {
						cp.pos[j]++;
					}
				} else {
					var ic = (pcleared[i] + 1);
					if (ic >= cp.n) {
						ic = 0;
					}
					while (cp.typ[ic] <= 0) {
						ic++;
						if (ic >= cp.n) {
							ic = 0;
						}
					}
					if (pyo((car[i].x / 10), (cp.x[ic] / 10), (car[i].z / 10), (cp.z[ic] / 10)) > pyo((car[j].x / 10), (cp.x[ic] / 10), (car[j].z / 10), (cp.z[ic] / 10))) {
						cp.pos[i]++;
					} else {
						cp.pos[j]++;
					}
				}
			}
		}
		if (cp.stage > 2) {
			for (var i = 0; i < ncars; i++) {
				if ((cp.clear[i] == (cp.nlaps * cp.nsp)) && (cp.pos[i] == 0)) {
					if (i == 0) {
						for (var j = 0; j < ncars; j++) {
							if (cp.pos[j] == 1) {
								secar = j;
							}
						}
						if ((pyo((car[0].x / 10), (car[secar].x / 10), (car[0].z / 10), (car[secar].z / 10)) < 14000) && ((cp.clear[0] - clear[secar]) == 1)) {
							catchfin = 43;
						}
					} else {
						if ((cp.pos[0] == 1) && (pyo((car[0].x / 10), (car[i].x / 10), (car[0].z / 10), (car[i].z / 10)) < 14000) && ((clear[i] - clear[0]) == 1)) {
							catchfin = 43;
							secar = i;
						}
					}
				}
			}
		}
	}
	cp.wasted = 0;
	for (var i = 0; i < ncars; i++) {
		if (im != i) {
			if (dest[i]) {
				cp.wasted++;
			}
		}
	}
	if (catchfin != 0) {
		catchfin--;
		if (catchfin == 0) {
			catchnow((4 + cp.pos[0]));
			if (htyp == (4 + cp.pos[0])) {
				hscar = secar;
				if (htyp > 5) {
					htyp = 5;
				}
			}
		}
	}
}
var xstart = [0, -35, 35, 0, -35, 35, 0, 50, 100, -50, -100];
var zstart = [-76, -38, -38, 0, 38, 38, 76, 50, 100, 50, 100];
function newcar() {
	return {
		typ: 0,
		x: 0,
		y: 0,
		z: 0,
		xy: 0,
		xz: 0,
		zy: 0,
		mat: null,
		grat: 0,
		keyx: [],
		keyz: [],
		wzy: 0,
		wxz: 0,
		ctxl: [],
		fcnt: 0
	};
}
var car = [];
for (var i = 0; i < ncars; i++) {
	car[i] = newcar();
}
function inishcars() {
	for (var i = 0; i < ncars; i++) {
		fixcar(i);
		if (carobj[car[i].typ].iscar == 2) carobj[car[i].typ].iscar = 1;
		car[i].fxAlpha = 0;
		car[i].typ = sel[i];
		var cRad = carobj[car[i].typ];
		car[i].whl = cRad.visualWheels ? [] : [wheel(), wheel(), wheel(), wheel()];
		car[i].whl.legacyWheels = [];
		car[i].shad = {
			x: car[i].x,
			y: 0.4,
			z: car[i].z,
			mat: mat4.create(),
			ont: 0,
			intershad: false
		};
car[i].grat = cRad.customGrat !== undefined ? cRad.customGrat : (wly[car[i].typ][1] + (1.5 * wlh[car[i].typ][1]));
		if (!hotStart) {
			car[i].x = (xstart[i] + (4 * Math.random()) - 2);
			car[i].y = car[i].grat;
			car[i].z = zstart[i];
			car[i].xy = 0;
			car[i].xz = 0;
			car[i].zy = 0;
			car[i].wzy = 0;
			car[i].wxz = 0;
		}
		if (i == (ncars - 1)) hotStart = false;
		car[i].keyx[0] = -wlx[car[i].typ][0];
		car[i].keyz[0] = wlz[car[i].typ][0];
		car[i].keyx[1] = wlx[car[i].typ][0];
		car[i].keyz[1] = wlz[car[i].typ][0];
		car[i].keyx[2] = -wlx[car[i].typ][1];
		car[i].keyz[2] = wlz[car[i].typ][1];
		car[i].keyx[3] = wlx[car[i].typ][1];
		car[i].keyz[3] = wlz[car[i].typ][1];
		car[i].mat = mat4.create();
		car[i].ctxl[0] = Math.random();
		car[i].ctxl[1] = Math.random();
		car[i].fcnt = 0;
	}
}
function sortcars(stage) {
	ncars = numberOfCars;
	for (var i = 1; i < ncars; i++) {
		sel[i] = -1;
	}
	var oks = [];
	var ti = ncars;
	//the below if statement seems to control what "boss" car is used in a stage...
	if ((sel[0] != Math.floor(10 + ((stage + 1) / 2))) && (stage != 17) /*&& (ncars != 1)*/) {
		sel[(ncars - 1)] = Math.floor(10 + ((stage + 1) / 2));
		ti = (ncars - 1);
	}
	for (var i = 1; i < ti; i++) {
		oks[i] = false;
		
		// make all cars el-king:
		//sel[i] = 14;
		//oks[i] = true;
		//okcar = true;
		
		while (!oks[i]) {
			sel[i] = Math.floor(Math.random() * (28 + (10 * (stage / 17))));
			if (sel[i] >= 19) {
				sel[i] -= 19;
			}
			if (sel[i] == 19) {
				sel[i] = 18;
			}
			oks[i] = true;
			for (var j = 0; j < ncars; j++) {
				if ((i != j) && (sel[i] == sel[j])) {
					oks[i] = false; //this seems to control whether multiple of the same car appears...
				}
			}
			if ((stage != 15) && (stage != 16)) {
				var outproba = (((18 - sel[i]) / 18) * (stage / 16));
				if (outproba > 0.8) {
					outproba = 0.8;
				}
				if (stage == 17) {
					if (outproba > 0.5) {
						outproba = 0.5;
					}
				}
				if (outproba > Math.random()) {
					oks[i] = false;
				}
			}
			if (((sel[i] - 10) * 2) > unlocked) {
				oks[i] = false;
			}
			if ((stage == 6) && (unlocked == 6) && (sel[i] == 2 || sel[i] == 4 || sel[i] == 6 || sel[i] == 9)) {
				oks[i] = false;
			}
			if ((stage == 8) && (unlocked == 8) && (sel[i] == 4 || sel[i] == 6 || sel[i] == 9)) {
				if (Math.random() > Math.random()) {
					oks[i] = false;
				}
			}
			if ((stage == 9) && (unlocked == 9) && (sel[i] == 4 || sel[i] == 3 || sel[i] == 0 || sel[i] == 2)) {
				if (Math.random() > Math.random()) {
					oks[i] = false;
				}
			}
			if ((stage == 10) && (unlocked == 10) && (sel[i] == 2 || sel[i] == 6 || sel[i] == 9 || sel[i] == 14)) {
				if (Math.random() > Math.random()) {
					oks[i] = false;
				}
			}
			if ((stage == 11) && (unlocked == 11) && (sel[i] == 0 || sel[i] == 1 || sel[i] == 2 || sel[i] == 3 || sel[i] == 4 || sel[i] == 14)) {
				oks[i] = false;
			}
			if ((stage == 12) && (unlocked == 12) && (sel[i] <= 4)) {
				oks[i] = false;
			}
			if ((stage == 13) && (unlocked == 13)) {
				if (sel[i] <= 4) {
					oks[i] = false;
				}
				if (sel[i] == 14 || sel[i] == 16) {
					if (Math.random() > Math.random()) {
						oks[i] = false;
					}
				}
			}
			if ((stage == 14) && (unlocked == 14) && (sel[i] == 0 || sel[i] == 2 || sel[i] == 3 || sel[i] == 4 || sel[i] == 6 || sel[i] == 9 || sel[i] == 14 || sel[i] == 16)) {
				oks[i] = false;
			}
			if ((stage == 15) && (unlocked == 15)) {
				if (sel[i] < 5) {
					oks[i] = false;
				}
				if (sel[i] < 11) {
					if (Math.random() > 0.1) {
						oks[i] = false;
					}
				}
			}
			if ((stage == 16) && (unlocked == 16)) {
				if (sel[i] < 11) {
					oks[i] = false;
				}
			}
		}
	}
	if ((stage == 6) && (unlocked == 6)) {
		var okcar = false;
		for (var i = 0; i < ncars; i++) {
			if (sel[i] == 11) {
				okcar = true;
			}
		}
		if (!okcar) {
			var ssel = 18;
			var ssi = 1;
			for (var i = 1; i < ti; i++) {
				if (sel[i] < ssel) {
					ssel = sel[i];
					ssi = i;
				}
			}
			sel[ssi] = 11;
		}
	}
	if ((stage == 12) && (unlocked == 12)) {
		var okcar = false;
		for (var i = 0; i < 7; i++) {
			if (sel[i] == 14) {
				okcar = true;
			}
		}
		if (!okcar) {
			var ssi = Math.floor(1 + (5 * Math.random()));
			if (ssi == 6) {
				ssi = 5;
			}
			sel[ssi] = 14;
		}
	}
	if ((stage == 16) && (unlocked == 16)) {
		var okcar = false;
		for (var i = 0; i < ncars; i++) {
			if (sel[i] == 16) {
				okcar = true;
			}
		}
		if (!okcar) {
			var ssi = Math.floor(1 + (5 * Math.random()));
			if (ssi == 6) {
				ssi = 5;
			}
			sel[ssi] = 16;
		}
		var tk = 1;
		if (Math.random() > Math.random()) {
			tk = 2;
		}
		for (var i = 3; i < 6; i++) {
			if (sel[i] == 16) {
				sel[i] = sel[tk];
				sel[tk] = 16;
			}
		}
		if (tk == 1) {
			tk = 2;
		} else {
			tk = 1;
		}
		for (var i = 3; i < 6; i++) {
			if (sel[i] == 14) {
				sel[i] = sel[tk];
				sel[tk] = 14;
			}
		}
		tk = 4;
		if (Math.random() > Math.random()) {
			tk = 5;
		}
		for (var i = 1; i < 4; i++) {
			if (sel[i] == 15) {
				sel[i] = sel[tk];
				sel[tk] = 15;
			}
		}
	}
}

// everything that has an array length of 7 is assumed to be something to do with ncars.... how bad can i fuck this up?




var fpnt = [0, 0, 0, 0, 0];

var rampp = [0, 0, 0, 0, 0, 0, 0];
var turntyp = [0, 0, 0, 0, 0, 0, 0];
var aim = [0, 0, 0, 0, 0, 0, 0];
var saftey = [30, 30, 30, 30, 30, 30, 30];
var mustland = [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5];
var usebounce = [false, false, false, false, false, false, false];
var trickprf = [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5];
var stuntf = [0, 0, 0, 0, 0, 0, 0];
var lastl = [false, false, false, false, false, false, false], wlastl = [false, false, false, false, false, false, false];
//var hold = [0, 0, 0, 0, 0, 0, 0], wall = [-1, -1, -1, -1, -1, -1, -1], lwall = [-1, -1, -1, -1, -1, -1, -1];
var stcnt = [0, 0, 0, 0, 0, 0, 0], statusque = [0, 0, 0, 0, 0, 0, 0];
var turncnt = [0, 0, 0, 0, 0, 0, 0], randtcnt = [0, 0, 0, 0, 0, 0, 0];
var upcnt = [0, 0, 0, 0, 0, 0, 0];
var trickfase = [0, 0, 0, 0, 0, 0, 0], swat = [0, 0, 0, 0, 0, 0, 0];
var udcomp = [false, false, false, false, false, false, false], lrcomp = [false, false, false, false, false, false, false], udbare = [false, false, false, false, false, false, false], lrbare = [false, false, false, false, false, false, false];
var onceu = [false, false, false, false, false, false, false], onced = [false, false, false, false, false, false, false], oncel = [false, false, false, false, false, false, false], oncer = [false, false, false, false, false, false, false];
var lrdirect = [0, 0, 0, 0, 0, 0, 0], uddirect = [0, 0, 0, 0, 0, 0, 0], lrstart = [0, 0, 0, 0, 0, 0, 0], udstart = [0, 0, 0, 0, 0, 0, 0], oxy = [0, 0, 0, 0, 0, 0, 0], ozy = [0, 0, 0, 0, 0, 0, 0], flycnt = [0, 0, 0, 0, 0, 0, 0];
var lrswt = [false, false, false, false, false, false, false], udswt = [false, false, false, false, false, false, false], gowait = [false, false, false, false, false, false, false];
var actwait = [0, 0, 0, 0, 0, 0, 0], cntrn = [0, 0, 0, 0, 0, 0, 0];
var revstart = [0, 0, 0, 0, 0, 0, 0], oupnt = [0, 0, 0, 0, 0, 0, 0];
var wtz = [0, 0, 0, 0, 0, 0, 0], wtx = [0, 0, 0, 0, 0, 0, 0], frx = [0, 0, 0, 0, 0, 0, 0], frz = [0, 0, 0, 0, 0, 0, 0], frad = [0, 0, 0, 0, 0, 0, 0];
var apunch = [0, 0, 0, 0, 0, 0, 0];
var exitattack = [false, false, false, false, false, false, false];
var avoidnlev = [0, 0, 0, 0, 0, 0, 0];
function inishcontrol() {
	if (cp.stage != 9) {
		for (var j = 0; j < nf; j++) {
			var pyclos = -10;
			for (var i = 0; i < cp.n; i++) {
				if ((pyo((obo[fi[j]].x / 10), (cp.x[i] / 10), (obo[fi[j]].z / 10), (cp.z[i] / 10)) < pyclos) || (pyclos == -10)) {
					pyclos = pyo((obo[fi[j]].x / 10), (cp.x[i] / 10), (obo[fi[j]].z / 10), (cp.z[i] / 10));
					fpnt[j] = i;
				}
			}
		}
		for (var i = 0; i < nf; i++) {
			fpnt[i] -= 4;
			if (fpnt[i] < 0) {
				fpnt[i] += cp.nsp;
			}
			if ((cp.stage == 15) && (i == 2)) {
				fpnt[i] = 71;
			}
		}
	} else {
		if (cp.stage == 9) {
			fpnt[1] = 36;
			fpnt[0] = 42;
		}
	}
	
	pan = [];
	attack = [];
	acr = [];
	afta = [];
	trfix = [];
	acuracy = [];
	upwait = [];
	forget = [];
	bulistc = [];
	runbul = [];
	revstart = [];
	oupnt = [];
	gowait = [];
	apunch = [];
	exitattack = [];
	hold = [];
	perfection = [];
	acuracy = [];
	agressed = [];
	skiplev = [];
	clrnce = [];
	
	for (var c = playerAIBit; c < ncars; c++) {
		pan[c] = 0;
		attack[c] = 0;
		acr[c] = 0;
		afta[c] = false;
		window.trfix[c] = 0;
		acuracy[c] = 0;
		upwait[c] = 0;
		forget[c] = false;
		bulistc[c] = false;
		runbul[c] = 0;
		revstart[c] = 0;
		oupnt[c] = 0;
		gowait[c] = false;
		apunch[c] = 0;
		exitattack[c] = false;
		hold[c] = 0;
		perfection[c] = false;
		acuracy[c] = 0;
		agressed[c] = false;
		skiplev[c] = 1;
		clrnce[c] = 5;
		if (cp.stage == 6) {
			hold[c] = 50;
		}
		if (cp.stage == 7) {
			hold[c] = 10;
		}
		if ((cp.stage == 8) && (c != 6)) {
			hold[c] = 50;
		}
		if (cp.stage == 10) {
			hold[c] = 60;
		}
		if (cp.stage == 11) {
			if (c != 6) {
				hold[c] = 35;
				revstart[c] = 25;
			} else {
				hold[c] = 5;
			}
			statusque[c] = 0;
		}
		if (cp.stage == 12) {
			if (c != 6) {
				hold[c] = Math.floor(20 + (10 * Math.random()));
				revstart[c] = Math.floor(10 + (10 * Math.random()));
			} else {
				hold[c] = 5;
			}
			statusque[c] = 0;
		}
		if (cp.stage == 14) {
			hold[c] = 30;
			statusque[c] = 0;
			if (c != 6) {
				revstart[c] = 1;
			}
		}
		if (cp.stage == 15) {
			hold[c] = 40;
		}
		if (cp.stage == 16) {
			hold[c] = 20;
		}
		u[c].left = false;
		u[c].right = false;
		u[c].up = false;
		u[c].down = false;
		u[c].handb = false;
	}
}
function control() {
	for (var c = playerAIBit; c < ncars; c++) {
		var cn = car[c].typ;
		u[c].left = false;
		u[c].right = false;
		u[c].up = false;
		u[c].down = false;
		u[c].handb = false;
		if (!dest[c]) {
			if (carIsGrounded[c]) {
				if (stcnt[c] > statusque[c]) {
					var tstage = cp.stage;
					acuracy[c] = Math.floor((7 - cp.pos[c]) * (cp.pos[0]) * (6 - (tstage * 2)));
					if (acuracy[c] < 0) {
						acuracy[c] = 0;
					}
					clrnce[c] = 5;
					if (cp.stage == 6 || cp.stage == 11) {
						clrnce[c] = 2;
					}
					if (cp.stage == 12) {
						if (pcleared[c] == 27 || pcleared[c] == 17) {
							clrnce[c] = 3;
						}
					}
					if (cp.stage == 16) {
						clrnce[c] = 3;
					}
					var mw = 0;
					if (cp.stage == 1) {
						mw = 2;
					}
					if (cp.stage == 2) {
						mw = 1.5;
					}
					if ((cp.stage == 3) && (cn != 12)) {
						mw = 0.5;
					}
					if (cp.stage == 4) {
						mw = 0.5;
					}
					upwait[c] = Math.floor((cp.pos[0] - cp.pos[c]) * (cp.pos[0] - cp.pos[c]) * (cp.pos[0] - cp.pos[c]) * mw);
					if (upwait[c] > 80) {
						upwait[c] = 80;
					}
					if (cp.stage == 1) {
						if (upwait[c] < 20) {
							upwait[c] = 20;
						}
					}
					mw = 0;
					if (cp.stage == 1 || cp.stage == 2) {
						mw = 1;
					}
					if (cp.stage == 3) {
						mw = 0.5;
					}
					if (cp.stage == 4) {
						mw = 0.5;
					}
					if (cp.stage == 5) {
						mw = 0.2;
					}
					if ((cp.pos[c] - cp.pos[0]) >= -1) {
						skiplev[c] -= 0.1;
						if (skiplev[c] < 0) {
							skiplev[c] = 0;
						}
					} else {
						skiplev[c] += 0.2;
						if (skiplev[c] > mw) {
							skiplev[c] = mw;
						}
					}
					if (cp.stage == 9 || cp.stage == 12) {
						skiplev[c] = 1;
					}
					if (cp.stage == 11) {
						skiplev[c] = 0;
						if (pcleared[c] == 89 || pcleared[c] == 18) {
							skiplev[c] = 1;
						}
						if (pcleared[c] == 45 || pcleared[c] == 52) {
							skiplev[c] = 0.5;
						}
					}
					if ((cp.stage == 13) && (pcleared[c] == 20)) {
						skiplev[c] = 1;
					}
					if (cp.stage == 14) {
						skiplev[c] = 1;
						if (cn == 17) {
							if (Math.random() > 0.8) {
								acr[c] = 1;
							} else {
								acr[c] = 0;
							}
						}
					}
					if (cp.stage == 15) {
						skiplev[c] = 0;
					}
					if (cp.stage == 16) {
						if (pcleared[c] >= 45) {
							skiplev[c] = 0;
						} else {
							skiplev[c] = 1;
						}
					}
					rampp[c] = Math.floor((Math.random() * 4) - 2);
					if (rampp[c] == 2) {
						rampp[c] = 1;
					}
					if (power[c] == 98) {
						rampp[c] = -1;
					}
					if ((power[c] < 75) && (rampp[c] == -1)) {
						rampp[c] = 0;
					}
					if (power[c] < 60) {
						rampp[c] = 1;
					}
					if (cp.stage == 11) {
						if (pcleared[c] == 18) {
							rampp[c] = 2;
						}
					}
					if (cp.stage == 12) {
						if (pcleared[c] == 17) {
							rampp[c] = 2;
						}
					}
					if (cp.stage == 15 || cp.stage == 16) {
						rampp[c] = 0;
					}
					if (cntrn[c] == 0) {
						agressed[c] = false;
						turntyp[c] = Math.floor(Math.random() * 4);
						if (turntyp[c] == 4) {
							turntyp[c] = 3;
						}
						if ((cp.stage == 3) && (cn == 12)) {
							turntyp[c] = 1;
							if (attack[c] == 0) {
								agressed[c] = true;
							}
						}
						if (((cp.pos[0] - cp.pos[c]) < 0) || (cp.stage == 10)) {
							turntyp[c] = Math.floor(Math.random() * 2);
							if (turntyp[c] == 2) {
								turntyp[c] = 1;
							}
						}
						if (cp.stage == 11) {
							if (pcleared[c] == 89) {
								if (point[c] >= 5) {
									turntyp[c] = 2;
								} else {
									turntyp[c] = 0;
								}
							}
							if (pcleared[c] == 9) {
								turntyp[c] = 2;
							}
						}
						if (cp.stage == 13) {
							if (pcleared[c] == 20 || pcleared[c] == 36 || pcleared[c] == 52) {
								turntyp[c] = 1;
							} else {
								if (turntyp[c] == 3) {
									turntyp[c] = 1;
								}
							}
						}
						if (cp.stage == 14) {
							turntyp[c] = 0;
						}
						if (attack[c] != 0) {
							turntyp[c] = 2;
							if (cp.stage == 9 || cp.stage == 11 || cp.stage == 13 || cp.stage == 16 || cp.stage == 17) {
								turntyp[c] = Math.floor(Math.random() * 3);
								if (turntyp[c] == 3) {
									turntyp[c] = 2;
								}
							}
							if (cp.stage == 16) {
								if (cn == 14) {
									turntyp[c] = 0;
								}
							}
						}
						if (cp.stage == 6 || cp.stage == 7 || cp.stage == 8 || cp.stage == 10 || cp.stage == 11 || cp.stage == 12 || cp.stage == 14 || cp.stage == 16 || cp.stage == 17) {
							agressed[c] = true;
						}
						cntrn[c] = 5;
					} else {
						cntrn[c]--;
					}
					saftey[c] = Math.floor(((98 - power[c]) * 0.5) * ((Math.random() * 0.5) + 0.5));
					if (saftey[c] > 20) {
						saftey[c] = 20;
					}
					mw = 0;
					if (cp.stage == 1) {
						mw = 0.9;
					}
					if (cp.stage == 2) {
						mw = 0.7;
					}
					if (cp.stage == 3) {
						mw = 0.4;
					}
					mustland[c] = (mw + ((Math.random() / 2) - 0.25));
					mw = 1;
					if (cp.stage == 1) {
						mw = 5;
					}
					if (cp.stage == 2) {
						mw = 2;
					}
					if (cp.stage == 3) {
						mw = 1.5;
					}
					if (power[c] > 50) {
						if ((cp.pos[0] - cp.pos[c]) > 0) {
							saftey[c] *= mw;
						} else {
							mustland[c] = 0;
						}
					} else {
						mustland[c] -= 0.5;
					}
					if (cp.stage == 6) {
						if (cn == 13) {
							mustland[c] = 0;
						}
					}
					if (cp.stage == 8 || cp.stage == 10 || cp.stage == 12 || cp.stage == 14 || cp.stage == 16) {
						mustland[c] = 0;
					}
					stuntf[c] = 0;
					if (cp.stage == 10) {
						if (((cp.pos[c] - cp.pos[0]) > 1) || (Math.random() > Math.random())) {
							stuntf[c] = 1;
							saftey[c] = 10;
						} else {
							stuntf[c] = 2;
						}
					}
					if ((cp.stage == 11) && (pcleared[c] == 18)) {
						stuntf[c] = 2;
					}
					if ((cp.stage == 11) && (cn == 16)) {
						stuntf[c] = 3;
					}
					if (cp.stage == 14) {
						if (cn == 17) {
							stuntf[c] = 4;
							saftey[c] = 20;
						} else {
							saftey[c] = 10;
							if (pcleared[c] == 47) {
								stuntf[c] = 2;
							}
						}
					}
					if (cp.stage == 16) {
						mustland[c] = 0;
						saftey[c] = 20;
						if (pcleared[c] == 152 || pcleared[c] == 20) {
							stuntf[c] = 2;
						}
						if (pcleared[c] == 35) {
							stuntf[c] = 1;
						}
						if (pcleared[c] == 112) {
							stuntf[c] = 1;
						}
						if (pcleared[c] == 120) {
							stuntf[c] = 2;
						}
						avoidnlev[c] = Math.floor(2700 * Math.random());
					}
					trickprf[c] = (((power[c] - 38) / 50) - (Math.random() * 0.5));
					if (power[c] < 60) {
						trickprf[c] = -1;
					}
					if ((cp.stage == 3) && (cn == 12)) {
						if (trickprf[c] > 0.7) {
							trickprf[c] = 0.7;
						}
					}
					if ((cp.stage == 6) && (cn != 13)) {
						if (trickprf[c] > 0.3) {
							trickprf[c] = 0.3;
						}
					}
					if (cp.stage == 8) {
						if (trickprf[c] > 0.2) {
							trickprf[c] = 0.2;
						}
					}
					if (cp.stage == 11) {
						if (trickprf[c] != -1) {
							trickprf[c] *= 0.75;
						}
					}
					if (cp.stage == 12) {
						if (pcleared[c] == 55 || pcleared[c] == 7) {
							trickprf[c] = -1;
						}
					}
					if (cp.stage == 14) {
						if (trickprf[c] > 0.5) {
							trickprf[c] = 0.5;
						}
					}
					if (cp.stage == 17) {
						trickprf[c] = -1;
					}
					if (Math.random() > (power[c] / 100)) {
						usebounce[c] = true;
					} else {
						usebounce[c] = false;
					}
					if (cp.stage == 4) {
						usebounce[c] = true;
					}
					if (cp.stage == 6) {
						if (cn == 13) {
							usebounce[c] = false;
						} else {
							usebounce[c] = true;
						}
					}
					if (cp.stage == 9 || cp.stage == 10 || cp.stage == 14) {
						usebounce[c] = false;
					}
					if (Math.random() > (hitmag[c] / carDefinition.maxmag[cn])) {
						perfection[c] = false;
					} else {
						perfection[c] = true;
					}
					if ((100 * hitmag[c] / carDefinition.maxmag[cn]) > 60) {
						perfection[c] = true;
					}
					if ((cp.stage == 3) && (cn == 12)) {
						perfection[c] = true;
					}
					if (cp.stage == 6 || cp.stage == 8 || cp.stage == 10 || cp.stage == 11 || cp.stage == 12 || cp.stage == 14 || cp.stage == 16 || cp.stage == 17) {
						perfection[c] = true;
					}
					if ((cp.stage == 15) && (cn == 18)) {
						perfection[c] = true;
					}
					if (attack[c] == 0) {
						var startsway = true;
						if (cp.stage == 3 || cp.stage == 1 || cp.stage == 4 || cp.stage == 9 || cp.stage == 13 || cp.stage == 16) {
							startsway = afta[c];
						}
						if (cp.stage == 6 || cp.stage == 8 || cp.stage == 10 || cp.stage == 14) {
							startsway = false;
						}
						var onlyou = false;
						if ((cp.stage == 3) && (cn == 12)) {
							onlyou = true;
						}
						if ((cp.stage == 8) && (cn == 14)) {
							onlyou = true;
						}
						if ((cp.stage == 9) && (cp.clear[0] >= 8) && (cp.pos[0] == 0)) {
							onlyou = true;
						}
						if (cp.stage == 11 || cp.stage == 12 || cp.stage == 13 || cp.stage == 15 || cp.stage == 16) {
							onlyou = true;
						}
						var powtoattack = 60;
						if (cp.stage == 3 || cp.stage == 17) {
							powtoattack = 30;
						}
						if (cp.stage == 4) {
							powtoattack = 20;
						}
						if ((cp.stage == 5) && (c != 6)) {
							powtoattack = 40;
						}
						if ((cp.stage == 2 || cp.stage == 13) && (cn == 16)) {
							powtoattack = 50;
						}
						if (cp.stage == 7) {
							powtoattack = 40;
						}
						if ((cp.stage == 8) && (cn == 14)) {
							powtoattack = 40;
						}
						if ((cp.stage == 9) && (onlyou)) {
							powtoattack = 30;
						}
						if ((cp.stage == 11) && (bulistc[c])) {
							powtoattack = 30;
						}
						if (cp.stage == 12) {
							powtoattack = 50;
						}
						if ((cp.stage == 15) && (bulistc[c])) {
							powtoattack = 40;
						}
						if (cp.stage == 16) {
							if (cn == 14) {
								powtoattack = 40;
							}
							if (cn == 16) {
								powtoattack = 50;
							}
							if (cn == 18 || cn == 12) {
								powtoattack = 50;
							}
							if (cp.pos[0] > cp.pos[c]) {
								powtoattack = 80;
							}
						}
						for (var i = 0; i < ncars; i++) {
							if ((i != c) && (cp.clear[i] != -1)) {
								var myxz = car[c].xz;
								if (u[c].zyinv) {
									myxz += 180;
								}
								while (myxz < 0) {
									myxz += 360;
								}
								while (myxz > 180) {
									myxz -= 360;
								}
								var ad = 0;
								if ((car[i].x - car[c].x) >= 0) {
									ad = 180;
								}
								var pnxz = (90 + ad + ((Math.atan(((car[i].z - car[c].z) / (car[i].x - car[c].x))) / 0.017453292519943295)));
								while (pnxz < 0) {
									pnxz += 360;
								}
								while (pnxz > 180) {
									pnxz -= 360;
								}
								var vis = Math.abs(myxz - pnxz);
								if (vis > 180) {
									vis = Math.abs(vis - 360);
								}
								var attackrad = (2000 * (Math.abs(cp.clear[i] - clear[c]) + 1));
								if ((cp.stage == 3) && (cn == 12)) {
									if (attackrad < 12000) {
										attackrad = 12000;
									}
								}
								if (cp.stage == 4) {
									if (attackrad < 4000) {
										attackrad = 4000;
									}
								}
								if ((cp.stage == 8) && (cn == 14)) {
									if (attackrad < 12000) {
										attackrad = 12000;
									}
									vis = 10;
								}
								if (cp.stage == 9) {
									if ((onlyou) && (attackrad < 12000)) {
										attackrad = 12000;
									}
								}
								if (cp.stage == 11) {
									if (bulistc[c]) {
										attackrad = 8000;
										vis = 10;
										afta[c] = true;
									} else {
										if (attackrad < 6000) {
											attackrad = 6000;
										}
									}
								}
								if ((cp.stage == 12) && (bulistc[c])) {
									attackrad = 6000;
									vis = 10;
								}
								if (cp.stage == 13) {
									if (cp.clear[c] - cp.clear[0] > 3) {
										attackrad = 21000;
									}
								}
								if (cp.stage == 15) {
									attackrad *= (Math.abs(cp.clear[i] - clear[c]) + 1);
									if (bulistc[c]) {
										attackrad = (4000 * (Math.abs(cp.clear[i] - clear[c]) + 1));
										vis = 10;
									}
								}
								if (cp.stage == 16) {
									if (cn == 14) {
										attackrad = 16000;
										vis = 10;
									}
									if (cn == 16) {
										attackrad = 6000;
										vis = 10;
									}
									if (cn == 18 || cn == 12) {
										attackrad *= (Math.abs(cp.clear[i] - clear[c]) + 1);
									}
								}
								var visan = (85 + (15 * (Math.abs(cp.clear[i] - clear[c]) + 1)));
								if ((cp.stage == 9) && (!onlyou)) {
									if ((car[0].typ != 14) || ((cp.clear[c] - cp.clear[0]) < 8)) {
										visan = 45;
									}
								}
								if (cp.stage == 13) {
									visan = 45;
								}
								if (cp.stage == 16) {
									if (cn == 18 || cn == 12 || cn == 17) {
										visan = (50 + (70 * Math.abs(cp.clear[i] - clear[c])));
									}
								}
								if ((vis < visan) && (pyo((car[c].x / 10), (car[i].x / 10), (car[c].z / 10), (car[i].z / 10)) < attackrad) && (afta[c]) && (power[c] > powtoattack)) {
									var bim = (35 - (Math.abs(cp.clear[i] - clear[c]) * 10));
									if (bim < 1) {
										bim = 1;
									}
									var atp = (((cp.pos[c] + 1) * (7 - cp.pos[i])) / bim);
									if (cp.stage != 17) {
										if (atp > 0.7) {
											atp = 0.7;
										}
									}
									if ((i != 0) && (cp.pos[0] < cp.pos[c])) {
										atp = 0;
									}
									if ((i != 0) && (onlyou)) {
										atp = 0;
									}
									if (cp.stage == 3) {
										if ((cn == 12) || ((cn == 16) && (bulistc[c]))) {
											atp *= 2;
										} else {
											atp *= 0.5;
										}
									}
									if ((cp.stage == 5) && (c == 6)) {
										atp *= 0.7;
									}
									if (cp.stage == 6) {
										atp = 0;
									}
									if ((cp.stage == 7) && (c == 6) && (i == 0)) {
										atp *= 1.5;
									}
									if (cp.stage == 8) {
										if ((bulistc[c]) && (i == 0)) {
											atp = 1;
										} else {
											atp = 0;
										}
									}
									if (cp.stage == 10) {
										atp = 0;
									}
									if (cp.stage == 11) {
										if ((bulistc[c]) && (i == 0)) {
											atp = 1;
										}
										if ((cp.pos[c] == 0) || ((cp.pos[c] == 1) && (cp.pos[0] == 0))) {
											atp = 0;
										}
									}
									if (cp.stage == 12) {
										if ((cn != 14) && (cn != 16)) {
											atp = 0;
										}
										if ((cn == 16 || cn == 14) && (i == 0)) {
											atp = 1;
										}
									}
									if (cp.stage == 14) {
										atp = 0;
									}
									if (cp.stage == 15) {
										if (cp.pos[c] == 0) {
											atp *= 0.5;
										}
										if (cp.pos[0] < cp.pos[c]) {
											atp *= 2;
										}
										if ((bulistc[c]) && (i == 0)) {
											atp = 1;
										}
									}
									if (cp.stage == 16) {
										if (cn != 17) {
											if (cp.pos[0] < cp.pos[c]) {
												if ((cp.clear[0] - cp.clear[c]) != 1) {
													atp *= 2;
												}
											}
										} else {
											atp *= 0.5;
										}
										if ((cn == 14 || cn == 16) && (i == 0) && (bulistc[c])) {
											atp = 1;
										}
										if ((cp.pos[c] == 0) || ((cp.pos[c] == 1) && (cp.pos[0] == 0))) {
											atp = 0;
										}
										if (((cp.clear[c] - cp.clear[0]) >= 5) && (i == 0)) {
											atp = 1;
										}
										if (cn == 11 || cn == 13 || cn == 15) {
											atp = 0;
										}
									}
									if (Math.random() < atp) {
										attack[c] = (40 * (Math.abs(cp.clear[i] - clear[c]) + 1));
										if (attack[c] > 500) {
											attack[c] = 500;
										}
										aim[c] = 0;
										if ((cp.stage == 3) && (cn == 12)) {
											if (Math.random() > Math.random()) {
												aim[c] = 1;
											}
										}
										if (cp.stage == 4) {
											if ((i == 0) && (cp.pos[0] < cp.pos[c])) {
												aim[c] = 1.5;
											} else {
												aim[c] = Math.random();
											}
										}
										if (cp.stage == 5) {
											aim[c] = (Math.random() * 1.5);
										}
										if (cp.stage == 7) {
											if (c != 6) {
												if ((Math.random() > Math.random()) || (cp.pos[0] < cp.pos[c])) {
													aim[c] = 1;
												}
											}
										}
										if ((cp.stage == 8) && (cn == 14)) {
											if (Math.random() > Math.random()) {
												aim[c] = (0.76 + (Math.random() * 0.76));
											}
										}
										if (cp.stage == 9) {
											aim[c] = 1;
											if ((car[0].typ != 14) || ((cp.clear[c] - cp.clear[0]) < 8)) {
												if ((attack[c] > 150) && (!onlyou)) {
													attack[c] = 150;
												}
											}
										}
										if (cp.stage == 11) {
											if (bulistc[c]) {
												aim[c] = 0.7;
												if (attack[c] > 150) {
													attack[c] = 150;
												}
											} else {
												aim[c] = Math.random();
											}
										}
										if (cp.stage == 12) {
											if (Math.random() > Math.random()) {
												aim[c] = 0.7;
												if (cn == 14) {
													aim[c] += 0.7;
												}
											}
											if (bulistc[c]) {
												if (attack[c] > 150) {
													attack[c] = 150;
												}
											}
										}
										if (cp.stage == 13) {
											if (attack[c] > 60) {
												attack[c] = 60;
											}
										}
										if (cp.stage == 15) {
											aim[c] = (Math.random() * 1.5);
											attack[c] = (attack[c] / 2);
											if (Math.random() > Math.random()) {
												exitattack[c] = true;
											} else {
												exitattack[c] = false;
											}
										}
										if (cp.stage == 16) {
											if (cn == 14) {
												aim[c] = (0.2 + (Math.random() * 0.8));
												attack[c] = 70;
											}
											if (cn == 16) {
												if (Math.random() > Math.random()) {
													aim[c] = 0.7;
												}
												if (attack[c] > 150) {
													attack[c] = 150;
												}
											}
											if (cn == 18 || cn == 12 || cn == 17) {
												aim[c] = (Math.random() * 1.5);
												if ((Math.abs(cp.clear[i] - clear[c]) <= 2) || cn == 17) {
													attack[c] = (attack[c] / 3);
												}
											}
										}
										acr[c] = i;
										turntyp[c] = Math.floor(1 + Math.random() * 2);
										if (turntyp[c] == 3) {
											turntyp[c] = 2;
										}
									}
								}
								if ((startsway) && (vis > 100) && (pyo((car[c].x / 10), (car[i].x / 10), (car[c].z / 10), (car[i].z / 10)) < 300) && (Math.random() > (0.6 - (cp.pos[c] / 10)))) {
									clrnce[c] = 0;
									acuracy[c] = 0;
								}
							}
						}
					}
					var norunfix = false;
					if (cp.stage == 6 || cp.stage == 10 || cp.stage == 11 || cp.stage == 14) {
						norunfix = true;
					}
					if ((cp.stage == 8) && (cn != 14)) {
						norunfix = true;
					}
					if ((cp.stage == 15) && (!bulistc[c])) {
						norunfix = true;
					}
					if (cp.stage == 17) {
						norunfix = true;
					}
					if (trfix[c] != 3) {
						trfix[c] = 0;
						var trunfix = 50;
						if (cp.stage == 16) {
							trunfix = 100;
						}
						if ((100 * hitmag[c] / carDefinition.maxmag[cn]) > trunfix) {
							trfix[c] = 1;
						}
						if (!norunfix) {
							var runfix = 80;
							if (cp.stage == 9) {
								runfix = 70;
							}
							if ((100 * hitmag[c] / carDefinition.maxmag[cn]) > runfix) {
								trfix[c] = 2; //do not conditional to always look for fix
							}
						}
					} else {
						upwait[c] = 0;
						acuracy[c] = 0;
						skiplev[c] = 1;
						clrnce[c] = 2;
					}
					if (!bulistc[c]) {
						if ((cp.stage == 8) && (cn == 14)) {
							bulistc[c] = true;
						}
						if ((cp.stage == 11) && (cn == 16)) {
							bulistc[c] = true;
						}
						if ((cp.stage == 12) && (cn == 16)) {
							bulistc[c] = true;
						}
						if ((cp.stage == 15) && ((cp.clear[0] - cp.clear[c]) >= 2) && (trfix[c] == 0)) {
							bulistc[c] = true;
							oupnt[c] = -1;
						}
						if (cp.stage == 16) {
							if ((cn == 14) && (cp.clear[c] >= 1)) {
								bulistc[c] = true;
							}
							if (cn == 16) {
								bulistc[c] = true;
							}
						}
						if (cp.stage == 5 || cp.stage == 8) {
							if ((cn == 16) && (Math.abs(cp.clear[0] - clear[c]) >= 2)) {
								bulistc[c] = true;
							}
						}
					} else {}
					stcnt[c] = 0;
					statusque[c] = Math.floor(20 * Math.random());
				} else {
					if (frgm >= physicsMultiplier) {
						stcnt[c]++;
					}
				}
			}
			var ride = false;
			if (usebounce[c]) {
				ride = anyCornerGrounded[c];
			} else {
				ride = carIsGrounded[c];
			}
			if (ride) {
				if (trickfase[c] != 0) {
					trickfase[c] = 0;
				}
				if (trfix[c] == 2 || trfix[c] == 3) {
					attack[c] = 0;
				}
				if (attack[c] == 0) {
					if (upcnt[c] < 30) {
						if (revstart[c] <= 0) {
							u[c].up = true;
						} else {
							u[c].down = true;
							if (frgm >= physicsMultiplier) {
								revstart[c]--;
							}
						}
					}
					if (upcnt[c] < (25 + actwait[c])) {
						if (frgm >= physicsMultiplier) {
							upcnt[c]++;
						}
					} else {
						upcnt[c] = 0;
						actwait[c] = upwait[c];
					}
					var pnt = point[c];
					var powbul = 50;
					if (cp.stage == 8) {
						powbul = 20;
					}
					if (cp.stage == 15) {
						powbul = 40;
					}
					if (cp.stage == 16) {
						if (cn == 14 || cn == 16) {
							powbul = 0;
						}
					}
					if ((!bulistc[c]) || (trfix[c] == 2) || (trfix[c] == 3) || (trfix[c] == 4) || (power[c] < powbul)) {
						var tpnt = 0;
						if ((rampp[c] == 1) && (cp.typ[pnt] <= 0)) {
							tpnt = (pnt + 1);
							if (tpnt >= cp.n) {
								tpnt = 0;
							}
							if (cp.typ[tpnt] == -2) {
								pnt = tpnt;
							}
						}
						if (rampp[c] == -1) {
							if (cp.typ[pnt] == -2) {
								pnt++;
								if (pnt >= cp.n) {
									pnt = 0;
								}
							}
						}
						if ((cp.stage != 9) || (pnt != 0)) {
							if (Math.random() > skiplev[c]) {
								tpnt = pnt;
								var notimpcp = false;
								if (cp.typ[tpnt] > 0) {
									var ic = 0;
									for (var i = 0; i < cp.n; i++) {
										if ((cp.typ[i] > 0) && (i < tpnt)) {
											ic++;
										}
									}
									notimpcp = (clear[c] != (ic + (nlaps[c] * cp.nsp)));
								}
								while (cp.typ[tpnt] == 0 || cp.typ[tpnt] == -1 || cp.typ[tpnt] == -3 || notimpcp) {
									pnt = tpnt;
									tpnt++;
									if (tpnt >= cp.n) {
										tpnt = 0;
									}
									notimpcp = false;
									if (cp.typ[tpnt] > 0) {
										var ic = 0;
										for (var i = 0; i < cp.n; i++) {
											if ((cp.typ[i] > 0) && (i < tpnt)) {
												ic++;
											}
										}
										notimpcp = (clear[c] != (ic + (nlaps[c] * cp.nsp)));
									}
								}
							} else {
								if (Math.random() > skiplev[c]) {
									while (cp.typ[pnt] == -1) {
										pnt++;
										if (pnt >= cp.n) {
											pnt = 0;
										}
									}
								}
							}
						}
						if ((cp.stage == 1) && (unlocked == 1)) {
							if (pnt == 20) {
								pnt = 0;
							}
						}
						if (cp.stage == 11) {
							if ((pcleared[c] == 18) && (pnt >= 26)) {
								if (pnt <= 32) {
									pnt = 32;
								} else {
									pnt = 38;
								}
							}
							if (pcleared[c] == 67) {
								pnt = 74;
							}
						}
						if (cp.stage == 12) {
							if (pcleared[c] == 27 || pcleared[c] == 37) {
								while (cp.typ[pnt] == -1) {
									pnt++;
									if (pnt >= cp.n) {
										pnt = 0;
									}
								}
							}
						}
						if (cp.stage == 13) {
							if ((pcleared[c] == 20) && (focus[c] == 36) && (car[c].y < 100)) {
								pnt = 30;
								if (pyo((car[c].x / 10), (cp.x[30] / 10), (car[c].z / 10), (cp.z[30] / 10)) < 1000) {
									focus[c] = -1;
								}
							}
							if ((pcleared[c] == 20) && (trfix[c] < 2)) {
								if ((pnt >= 26) && (pnt < 30)) {
									pnt = 30;
								}
							}
							if ((pcleared[c] == 52) && (trfix[c] < 2)) {
								pnt = 60;
							}
							if (trfix[c] == 3 || trfix[c] == 4) {
								nofocus[c] = true;
								if (pnt < 66) {
									pnt = 66;
								}
							}
							if (trfix[c] == 1) {
								fpnt[0] = 61;
							}
							if (trfix[c] == 2) {
								fpnt[0] = 65;
							}
							if ((100 * hitmag[c] / carDefinition.maxmag[cn]) < 10) {
								trfix[c] = 0;
							}
							if (trfix[c] == 3) {
								oupnt[c]++;
								if (oupnt[c] == 300) {
									trfix[c] = 0;
								}
							} else {
								if (oupnt[c] != 0) {
									oupnt[c] = 0;
								}
							}
						}
						if (cp.stage == 14) {
							if ((pcleared[c] == 47) && (pnt > 58) && (oupnt[c] == 0)) {
								oupnt[c] = 1;
							}
							if ((cn != 17) || (acr[c] == 0)) {
								while (cp.typ[pnt] == -1) {
									pnt++;
									if (pnt >= cp.n) {
										pnt = 0;
									}
								}
							}
						}
						if (cp.stage == 15) {
							if ((pcleared[c] == 10) && (trfix[c] < 2)) {
								if (pnt != 18) {
									pnt = 18;
								}
							}
						}
						if (cp.stage == 16) {
							if ((trfix[c] != 2) && (trfix[c] != 3)) {
								if ((pcleared[c] == 152) && (car[c].z < 2700)) {
									pnt = 5;
								}
								if ((pcleared[c] == 10) && (car[c].x < 700)) {
									pnt = 13;
								}
								if (pcleared[c] == 20) {
									if ((car[c].z < 6200) && (car[c].z > 3400)) {
										pnt = 126;
									}
									if (car[c].z < 3400) {
										pnt = 35;
									}
								}
								if ((pcleared[c] == 35) && (car[c].x < 6300) && (car[c].x > 4000)) {
									pnt = 116;
								}
								if ((pcleared[c] == 55) && (car[c].x < 4500)) {
									pnt = 59;
								}
								if (pcleared[c] == 64) {
									pnt = 74;
								}
								if (pcleared[c] == 74) {
									pnt = 82;
								}
								if (pcleared[c] == 82) {
									pnt = 92;
								}
								if (pcleared[c] == 103) {
									pnt = 112;
								}
								if ((pcleared[c] == 112) && (car[c].x > 3200)) {
									pnt = 120;
								}
								if ((pcleared[c] == 120) && (car[c].z > 2800)) {
									pnt = 129;
								}
								if ((pcleared[c] == 129)) {
									pnt = 152;
								}
							}
							if (((cp.clear[c] - cp.clear[0]) >= 2) && (pyo((car[c].x / 10), (car[0].x / 10), (car[c].z / 10), (car[0].z / 10)) < (1000 + avoidnlev[c]))) {
								var myxz = car[c].xz;
								if (u[c].zyinv) {
									myxz += 180;
								}
								while (myxz < 0) {
									myxz += 360;
								}
								while (myxz > 180) {
									myxz -= 360;
								}
								var ad = 0;
								if ((car[0].x - car[c].x) >= 0) {
									ad = 180;
								}
								var pnxz = Math.floor(90 + ad + ((Math.atan(((car[0].z - car[c].z) / (car[0].x - car[c].x))) / 0.017453292519943295)));
								while (pnxz < 0) {
									pnxz += 360;
								}
								while (pnxz > 180) {
									pnxz -= 360;
								}
								var vis = Math.abs(myxz - pnxz);
								if (vis > 180) {
									vis = Math.abs(vis - 360);
								}
								if (vis < 90) {
									wall[c] = 0;
								}
							}
						}
						if (rampp[c] == 2) {
							tpnt = (pnt + 1);
							if (tpnt >= cp.n) {
								tpnt = 0;
							}
							if ((cp.typ[tpnt] == -2) && (pnt != point[c])) {
								pnt--;
								if (pnt < 0) {
									pnt += cp.n;
								}
							}
						}
						if (bulistc[c]) {
							nofocus[c] = true;
							if (gowait[c]) {
								gowait[c] = false;
							}
						}
					} else {
						if (cp.stage != 15 || runbul[c] == 0) {
							pnt -= 2;
							if (pnt < 0) {
								pnt += cp.n;
							}
							while (cp.typ[pnt] == -4) {
								pnt--;
								if (pnt < 0) {
									pnt += cp.n;
								}
							}
						}
						if (cp.stage == 11) {
							if ((pnt < 38) && (pnt > 25)) {
								pnt = 25;
							}
						}
						if (cp.stage == 12) {
							if (!gowait[c]) {
								if (cp.clear[0] == 0) {
									wtx[c] = 350;
									wtz[c] = 1900;
									frx[c] = 350;
									frz[c] = 3900;
									frad[c] = 12000;
									oupnt[c] = 37;
									gowait[c] = true;
									afta[c] = false;
								}
								if (cp.clear[0] == 7) {
									wtx[c] = 4480;
									wtz[c] = 4032;
									frx[c] = 4480;
									frz[c] = 3472;
									frad[c] = 30000;
									oupnt[c] = 27;
									gowait[c] = true;
									afta[c] = false;
								}
								if (cp.clear[0] == 10) {
									wtx[c] = 0;
									wtz[c] = 4873.9;
									frx[c] = 0;
									frz[c] = 3858.9;
									frad[c] = 90000;
									oupnt[c] = 55;
									gowait[c] = true;
									afta[c] = false;
								}
								if (cp.clear[0] == 14) {
									wtx[c] = 350;
									wtz[c] = 1900;
									frx[c] = 1470;
									frz[c] = 3900;
									frad[c] = 45000;
									oupnt[c] = 37;
									gowait[c] = true;
									afta[c] = false;
								}
								if (cp.clear[0] == 18) {
									wtx[c] = 4830;
									wtz[c] = -455;
									frx[c] = 4830;
									frz[c] = 560;
									frad[c] = 90000;
									oupnt[c] = 17;
									gowait[c] = true;
									afta[c] = false;
								}
							}
							if (gowait[c]) {
								if (pyo((car[c].x / 10), (wtx[c] / 10), (car[c].z / 10), (wtz[c] / 10)) < 10000) {
									if (speed[c] > 5) {
										u[c].up = false;
									}
								}
								if (pyo((car[c].x / 10), (wtx[c] / 10), (car[c].z / 10), (wtz[c] / 10)) < 200) {
									u[c].up = false;
									u[c].handb = true;
								}
								if ((pcleared[0] == oupnt[c]) && (pyo((car[0].x / 10), (frx[c] / 10), (car[0].z / 10), (frz[c] / 10)) < frad[c])) {
									afta[c] = true;
									gowait[c] = false;
								}
								if (pyo((car[c].x / 10), (car[0].x / 10), (car[c].z / 10), (car[0].z / 10)) < 25) {
									afta[c] = true;
									gowait[c] = false;
									attack[c] = 200;
									acr[c] = 0;
								}
							}
						}
						if (cp.stage == 15) {
							if (oupnt[c] == -1) {
								var pyclos = -10;
								for (var i = 0; i < cp.n; i++) {
									if ((cp.typ[i] == -2) && (i < 71)) {
										if ((pyo((car[c].x / 10), (cp.x[i] / 10), (car[c].z / 10), (cp.z[i] / 10)) < pyclos) || (pyclos == -10)) {
											pyclos = pyo((car[c].x / 10), (cp.x[i] / 10), (car[c].z / 10), (cp.z[i] / 10));
											oupnt[c] = i;
										}
									}
								}
								oupnt[c]--;
								if (oupnt[c] < 0) {
									oupnt[c] += cp.n;
								}
							}
							if ((oupnt[c] >= 0) && (oupnt[c] < cp.n)) {
								pnt = oupnt[c];
								if (pyo((car[c].x / 10), (cp.x[pnt] / 10), (car[c].z / 10), (cp.z[pnt] / 10)) < 800) {
									oupnt[c] = -Math.floor(75 + (Math.random() * 200));
									runbul[c] = Math.floor(50 + (Math.random() * 100));
								}
							}
							if (oupnt[c] < -1) {
								oupnt[c]++;
							}
							if (runbul[c] != 0) {
								runbul[c]--;
							}
						}
						if (cp.stage == 16) {
							if (cn == 14) {
								if (power[c] > 60) {
									var i = pcleared[0];
									var found = -1;
									while (found == -1) {
										i++;
										if (i >= cp.n) {
											i -= cp.n;
											found = 152;
										}
										if (cp.typ[i] == 1 || cp.typ[i] == 2) {
											found = i;
										}
									}
									if (found == 129) {
										found = 152;
									}
									if (pyo((car[c].x / 10), (cp.x[found] / 10), (car[c].z / 10), (cp.z[found] / 10)) < 1000) {
										acr[c] = 0;
										aim[c] = 1;
										attack[c] = 100;
									}
									pnt = found;
								} else {
									var pyclos = -10;
									for (var i = 0; i < cp.n; i++) {
										if (obo[cp.obi[i]].typ == 24 || obo[cp.obi[i]].typ == 25 || obo[cp.obi[i]].typ == 43 || obo[cp.obi[i]].typ == 45) {
											if ((pyo((car[c].x / 10), (cp.x[i] / 10), (car[c].z / 10), (cp.z[i] / 10)) < pyclos) || (pyclos == -10)) {
												pyclos = pyo((car[c].x / 10), (cp.x[i] / 10), (car[c].z / 10), (cp.z[i] / 10));
												pnt = i;
											}
										}
									}
								}
							}
							if (cn == 16) {
								if (!gowait[c]) {
									if (pcleared[0] == 152 || pcleared[0] == 10 || pcleared[0] == 20) {
										wtx[c] = 820;
										wtz[c] = 120;
										frx[c] = 1364;
										frz[c] = 218;
										frad[c] = 50000;
										oupnt[c] = 35;
										gowait[c] = true;
										afta[c] = false;
										runbul[c] = 1;
									}
									if (pcleared[0] == 45 || pcleared[0] == 55) {
										if (power[c] > 60) {
											wtx[c] = 3000;
											wtz[c] = 1600;
											frx[c] = 4206;
											frz[c] = 1365;
											frad[c] = 30000;
											oupnt[c] = 64;
											gowait[c] = true;
											afta[c] = false;
											runbul[c] = 1;
										} else {
											pnt = 73;
										}
									}
									if (pcleared[0] == 92 || pcleared[0] == 103) {
										if (power[c] > 60) {
											wtx[c] = 6408.2;
											wtz[c] = 1571.4;
											frx[c] = 6184;
											frz[c] = 780;
											frad[c] = 90000;
											oupnt[c] = 112;
											gowait[c] = true;
											afta[c] = false;
											runbul[c] = 0;
										} else {
											pnt = 73;
										}
									}
									if ((pcleared[0] == 112) && (oupnt[c] == 112)) {
										stcnt[c] = 0;
										statusque[c] = 10;
										if (pyo((car[c].x / 10), (frx[c] / 10), (car[c].z / 10), (frz[c] / 10)) < 100) {
											attack[c] = 200;
											acr[c] = 0;
											aim[c] = 0.7;
											oupnt[c] = -1;
										}
									}
								}
								if (gowait[c]) {
									if (pyo((car[c].x / 10), (wtx[c] / 10), (car[c].z / 10), (wtz[c] / 10)) < 10000) {
										if (speed[c] > 5) {
											u[c].up = false;
										}
									}
									if (pyo((car[c].x / 10), (wtx[c] / 10), (car[c].z / 10), (wtz[c] / 10)) < 200) {
										u[c].up = false;
										u[c].handb = true;
									}
									if ((pcleared[0] == oupnt[c]) && (pyo((car[0].x / 10), (frx[c] / 10), (car[0].z / 10), (frz[c] / 10)) < frad[c])) {
										afta[c] = true;
										gowait[c] = false;
										if (runbul[c]) {
											attack[c] = 200;
											acr[c] = 0;
											aim[c] = 0.7;
										}
									}
									if (pyo((car[c].x / 10), (car[0].x / 10), (car[c].z / 10), (car[0].z / 10)) < 25) {
										afta[c] = true;
										gowait[c] = false;
										attack[c] = 200;
										acr[c] = 0;
									}
								}
							}
						}
						nofocus[c] = true;
					}
					if (cp.stage != 17) {
						if (missedcp[c] == 0 || forget[c] || trfix[c] == 4) {
							if (trfix[c] != 0) {
								var istr = 0;
								if ((cp.stage == 9) && (car[0].typ == 14) && ((cp.clear[c] - cp.clear[0]) >= 4)) {
									istr = 1;
								}
								if (cp.stage == 16) {
									istr = 2;
								}
								if (trfix[c] == 2) {
									if (cp.stage == 15) {
										istr = 2;
									}
									var pyclos = -10;
									var closi = 0;
									for (var i = istr; i < nf; i++) {
										if ((pyo((car[c].x / 10), (cp.x[fpnt[i]] / 10), (car[c].z / 10), (cp.z[fpnt[i]] / 10)) < pyclos) || (pyclos == -10)) {
											pyclos = pyo((car[c].x / 10), (cp.x[fpnt[i]] / 10), (car[c].z / 10), (cp.z[fpnt[i]] / 10));
											closi = i;
										}
									}
									if (cp.stage == 12) {
										closi = 1;
									}
									pnt = fpnt[closi];
									if (cp.special[closi]) {
										forget[c] = true;
									} else {
										forget[c] = false;
									}
								}
								for (var i = istr; i < nf; i++) {
									if (pyo((car[c].x / 10), (cp.x[fpnt[i]] / 10), (car[c].z / 10), (cp.z[fpnt[i]] / 10)) < 2000) {
										forget[c] = false;
										actwait[c] = 0;
										upwait[c] = 0;
										turntyp[c] = 2;
										randtcnt[c] = -1;
										acuracy[c] = 0;
										rampp[c] = 0;
										trfix[c] = 3;
									}
								}
								if (trfix[c] == 3) {
									nofocus[c] = true;
								}
							}
						}
					}
					if (turncnt[c] > randtcnt[c]) {
						if (!gowait[c]) {
							var ad = 0;
							if ((cp.x[pnt] - car[c].x) >= 0) {
								ad = 180;
							}
							pan[c] = Math.floor(90 + ad + ((Math.atan(((cp.z[pnt] - car[c].z) / (cp.x[pnt] - car[c].x))) / 0.017453292519943295)));
						} else {
							var ad = 0;
							if ((wtx[c] - car[c].x) >= 0) {
								ad = 180;
							}
							pan[c] = Math.floor(90 + ad + ((Math.atan(((wtz[c] - car[c].z) / (wtx[c] - car[c].x))) / 0.017453292519943295)));
						}
						turncnt[c] = 0;
						randtcnt[c] = Math.floor(acuracy[c] * Math.random());
					} else {
						if (frgm >= physicsMultiplier) {
							turncnt[c]++;
						}
					}
				} else {
					u[c].up = true;
					var ad = 0;
					var adsto = ((py(car[c].x, car[acr[c]].x, car[c].z, car[acr[c]].z) / 2) * aim[c]);
					var acx = (car[acr[c]].x - (adsto * msin(velocityYaw[acr[c]])));
					var acz = (car[acr[c]].z + (adsto * mcos(velocityYaw[acr[c]])));
					if ((acx - car[c].x) >= 0) {
						ad = 180;
					}
					pan[c] = (90 + ad + ((Math.atan(((acz - car[c].z) / (acx - car[c].x))) / 0.017453292519943295)));
					if (frgm >= physicsMultiplier) {
						attack[c]--;
					}
					if (attack[c] <= 0) {
						attack[c] = 0;
					}
					if ((cp.stage == 15) && (exitattack[c]) && (!bulistc[c]) && (missedcp[c] != 0)) {
						attack[c] = 0;
					}
					if ((cp.stage == 16) && (missedcp[c] != 0)) {
						if ((cp.pos[c] == 0) || ((cp.pos[c] == 1) && (cp.pos[0] == 0))) {
							attack[c] = 0;
						}
					}
					if ((cp.stage == 16) && (cp.pos[0] > cp.pos[c]) && (power[c] < 80)) {
						attack[c] = 0;
					}
				}
				var crxz = car[c].xz;
				if (u[c].zyinv) {
					crxz += 180;
				}
				while (crxz < 0) {
					crxz += 360;
				}
				while (crxz > 180) {
					crxz -= 360;
				}
				while (pan[c] < 0) {
					pan[c] += 360;
				}
				while (pan[c] > 180) {
					pan[c] -= 360;
				}
				if ((wall[c] != -1) && (hold[c] == 0)) {
					clrnce[c] = 0;
				}
				if (hold[c] == 0) {
					if (Math.abs(crxz - pan[c]) < 180) {
						if (Math.floor(Math.abs(crxz - pan[c])) > clrnce[c]) {
							if (crxz > pan[c]) {
								u[c].left = true;
								lastl[c] = true;
							} else {
								u[c].right = true;
								lastl[c] = false;
							}
							if ((Math.abs(crxz - pan[c]) > 50) && (speed[c] > carDefinition.swits[cn][0]) && (turntyp[c] != 0)) {
								if (turntyp[c] == 1) {
									u[c].down = true;
								}
								if (turntyp[c] == 2) {
									u[c].handb = true;
								}
								if (!agressed[c]) {
									u[c].up = false;
								}
							}
						}
					} else {
						if (Math.floor(Math.abs(crxz - pan[c])) < (360 - clrnce[c])) {
							if (crxz > pan[c]) {
								u[c].right = true;
								lastl[c] = false;
							} else {
								u[c].left = true;
								lastl[c] = true;
							}
							if ((Math.abs(crxz - pan[c]) < 310) && (speed[c] > carDefinition.swits[cn][0]) && (turntyp[c] != 0)) {
								if (turntyp[c] == 1) {
									u[c].down = true;
								}
								if (turntyp[c] == 2) {
									u[c].handb = true;
								}
								if (!agressed[c]) {
									u[c].up = false;
								}
							}
						}
					}
				}
				if (wall[c] != -1) {
					if (lwall[c] != wall[c]) {
						if (lastl[c]) {
							u[c].left = true;
						} else {
							u[c].right = true;
						}
						wlastl[c] = lastl[c];
						lwall[c] = wall[c];
					} else {
						if (wlastl[c]) {
							u[c].left = true;
						} else {
							u[c].right = true;
						}
					}
					if (build[obo[wall[c]].typ].dam != 0) {
						var hmlt = 1;
						if (build[obo[wall[c]].typ].skid == 1) {
							hmlt = 3;
						}
						hold[c] += hmlt;
						if (hold[c] > (10 * hmlt)) {
							hold[c] = (10 * hmlt);
						}
					} else {
						hold[c] = 1;
					}
					wall[c] = -1;
				} else {
					if (hold[c] != 0) {
						hold[c]--;
					}
				}
			} else {
				if (trickfase[c] == 0) {
					var upv = (((cornerVelY[c][0] + cornerVelY[c][1] + cornerVelY[c][2] + cornerVelY[c][3]) * (car[c].y + 5)) / 40);
					var divo = 3;
					if (cp.stage == 15 || cp.stage == 16) {
						divo = 10;
					}
					if ((cp.stage == 13) && (pcleared[c] == 20) && (point[c] > 32) && (cp.clear[c] - cp.clear[0] <= 3)) {
						upv = 0;
					}
					if ((cp.stage == 16) && (pcleared[c] == 120) && (car[c].z < 2200)) {
						upv = 0;
					}
					if ((upv > 7) && ((Math.random() > (trickprf[c] / divo)) || (stuntf[c] == 4))) {
						oxy[c] = pxy[c];
						ozy[c] = pzy[c];
						flycnt[c] = 0;
						uddirect[c] = 0;
						lrdirect[c] = 0;
						udswt[c] = false;
						lrswt[c] = false;
						trickfase[c] = 1;
						if (upv < 16) {
							uddirect[c] = -1;
							udstart[c] = 0;
							udswt[c] = false;
						} else {
							if (((Math.random() > Math.random()) && (stuntf[c] != 3)) || (stuntf[c] == 1) || (stuntf[c] == 2) || (stuntf[c] == 4)) {
								if ((stuntf[c] == 4) && (pcleared[c] == 47) && (oupnt[c] == 0)) {
									stuntf[c] = 5;
								}
								if ((Math.random() > Math.random() || stuntf[c] == 2 || stuntf[c] == 5) && (stuntf[c] != 1) && (stuntf[c] != 4)) {
									uddirect[c] = -1;
								} else {
									uddirect[c] = 1;
								}
								udstart[c] = Math.floor(10 * Math.random() * trickprf[c]);
								if (stuntf[c] == 4 || stuntf[c] == 5 || cp.stage == 16) {
									udstart[c] = 0;
								}
								if ((Math.random() > 0.85) && (stuntf[c] != 1) && (stuntf[c] != 4) && (stuntf[c] != 5)) {
									udswt[c] = true;
								}
								if ((Math.random() > (trickprf[c] + 0.3)) && (stuntf[c] != 1) && (stuntf[c] != 2) && (stuntf[c] != 4) && (stuntf[c] != 5)) {
									if (Math.random() > Math.random()) {
										lrdirect[c] = -1;
									} else {
										lrdirect[c] = 1;
									}
									lrstart[c] = Math.floor(30 * Math.random());
									if (Math.random() > 0.75) {
										lrswt[c] = true;
									}
								}
							} else {
								if (Math.random() > Math.random()) {
									lrdirect[c] = -1;
								} else {
									lrdirect[c] = 1;
								}
								lrstart[c] = Math.floor(10 * Math.random() * trickprf[c]);
								if (Math.random() > 0.75) {
									lrswt[c] = true;
								}
								if (Math.random() > (trickprf[c] + 0.3)) {
									if ((Math.random() > Math.random()) || (stuntf[c] == 3)) {
										uddirect[c] = -1;
									} else {
										uddirect[c] = 1;
									}
									udstart[c] = Math.floor(30 * Math.random());
									if (Math.random() > 0.85) {
										udswt[c] = true;
									}
								}
							}
						}
						if ((cp.stage == 16) && (cn == 16)) {
							lrdirect[c] = -1;
							lrstart[c] = 0;
							uddirect[c] = -1;
							udstart[c] = 0;
						}
						if (trfix[c] == 3 || trfix[c] == 4) {
							if (cp.stage != 8) {
								if (lrdirect[c] == -1) {
									uddirect[c] = -1;
								}
								lrdirect[c] = 0;
								if (power[c] < 60) {
									uddirect[c] = -1;
								}
							} else {
								if (uddirect[c] != 0) {
									uddirect[c] = -1;
								}
								lrdirect[c] = 0;
							}
						}
					} else {
						trickfase[c] = -1;
					}
					if (!afta[c]) {
						afta[c] = true;
					}
					if (trfix[c] == 3) {
						trfix[c] = 4;
						statusque[c] += 30;
					}
				}
				if (trickfase[c] == 1) {
					flycnt[c]++;
					if (lrdirect[c] != 0) {
						if (flycnt[c] > lrstart[c]) {
							if (lrswt[c]) {
								if (Math.abs(pxy[c] - oxy[c]) > 180) {
									if (lrdirect[c] == -1) {
										lrdirect[c] = 1;
									} else {
										lrdirect[c] = -1;
									}
									lrswt[c] = false;
								}
							}
							if (lrdirect[c] == -1) {
								u[c].handb = true;
								u[c].left = true;
							} else {
								u[c].handb = true;
								u[c].right = true;
							}
						}
					}
					if (uddirect[c] != 0) {
						if (flycnt[c] > udstart[c]) {
							if (udswt[c]) {
								if (Math.abs(pzy[c] - ozy[c]) > 180) {
									if (uddirect[c] == -1) {
										uddirect[c] = 1;
									} else {
										uddirect[c] = -1;
									}
									udswt[c] = false;
								}
							}
							if (uddirect[c] == -1) {
								u[c].handb = true;
								u[c].down = true;
							} else {
								u[c].handb = true;
								u[c].up = true;
								if (apunch[c] > 0) {
									u[c].down = true;
									apunch[c]--;
								}
							}
						}
					}
					if (((cornerVelY[c][0] + cornerVelY[c][1] + cornerVelY[c][2] + cornerVelY[c][3]) * 100 / (car[c].y + 5)) < -saftey[c]) {
						onceu[c] = false;
						onced[c] = false;
						oncel[c] = false;
						oncer[c] = false;
						lrcomp[c] = false;
						udcomp[c] = false;
						udbare[c] = false;
						lrbare[c] = false;
						trickfase[c] = 2;
						swat[c] = 0;
					}
				}
				if (trickfase[c] == 2) { //ai?
					if (swat[c] == 0) {
						if (dcomp[c] != 0 || ucomp[c] != 0) {
							udbare[c] = true;
						}
						if (lcomp[c] != 0 || rcomp[c] != 0) {
							lrbare[c] = true;
						}
						swat[c] = 1;
					}
					if (anyCornerGrounded[c]) {
						if (swat[c] == 1) {
							swat[c] = 2;
						}
					} else {
						if (swat[c] == 2) {
							if ((capsized[c]) && (Math.random() > mustland[c])) {
								if (udbare[c]) {
									lrbare[c] = true;
									udbare[c] = false;
								} else {
									if (lrbare[c]) {
										udbare[c] = true;
										lrbare[c] = false;
									}
								}
							}
							swat[c] = 3;
						}
					}
					if (udbare[c]) {
						var pzyr = (pzy[c] + 90);
						while (pzyr < 0) {
							pzyr += 360;
						}
						while (pzyr > 180) {
							pzyr -= 360;
						}
						pzyr = Math.abs(pzyr);
						if (Math.abs(lcomp[c] - rcomp[c]) < 5) {
							if (onced[c] || onceu[c]) {
								udcomp[c] = true;
							}
						}
						if (dcomp[c] > ucomp[c]) {
							if (capsized[c]) {
								if (udcomp[c]) {
									if (pzyr < 90) {
										u[c].up = true;
									} else {
										u[c].down = true;
									}
								} else {
									if (!onced[c]) {
										u[c].down = true;
									}
								}
							} else {
								if (udcomp[c]) {
									if ((perfection[c]) && (Math.abs(pzyr - 90) > 30)) {
										if (pzyr < 90) {
											u[c].up = true;
										} else {
											u[c].down = true;
										}
									}
								} else {
									if (Math.random() > mustland[c]) {
										u[c].up = true;
									}
								}
								onced[c] = true;
							}
						} else {
							if (capsized[c]) {
								if (udcomp[c]) {
									if (pzyr < 90) {
										u[c].up = true;
									} else {
										u[c].down = true;
									}
								} else {
									if (!onceu[c]) {
										u[c].up = true;
									}
								}
							} else {
								if (udcomp[c]) {
									if ((perfection[c]) && (Math.abs(pzyr - 90) > 30)) {
										if (pzyr < 90) {
											u[c].up = true;
										} else {
											u[c].down = true;
										}
									}
								} else {
									if (Math.random() > mustland[c]) {
										u[c].down = true;
									}
								}
								onceu[c] = true;
							}
						}
					}
					if (lrbare[c]) {
						var pxyr = (pxy[c] + 90);
						if (u[c].zyinv) {
							pxyr += 180;
						}
						while (pxyr < 0) {
							pxyr += 360;
						}
						while (pxyr > 180) {
							pxyr -= 360;
						}
						pxyr = Math.abs(pxyr);
						if (Math.abs(lcomp[c] - rcomp[c]) < 10) {
							if (oncel[c] || oncer[c]) {
								lrcomp[c] = true;
							}
						}
						if (lcomp[c] > rcomp[c]) {
							if (capsized[c]) {
								if (lrcomp[c]) {
									if (pxyr > 90) {
										u[c].left = true;
									} else {
										u[c].right = true;
									}
								} else {
									if (!oncel[c]) {
										u[c].left = true;
									}
								}
							} else {
								if (lrcomp[c]) {
									if ((perfection[c]) && (Math.abs(pxyr - 90) > 30)) {
										if (pxyr > 90) {
											u[c].left = true;
										} else {
											u[c].right = true;
										}
									}
								} else {
									if (Math.random() > mustland[c]) {
										u[c].right = true;
									}
								}
								oncel[c] = true;
							}
						} else {
							if (capsized[c]) {
								if (lrcomp[c]) {
									if (pxyr > 90) {
										u[c].left = true;
									} else {
										u[c].right = true;
									}
								} else {
									if (!oncer[c]) {
										u[c].right = true;
									}
								}
							} else {
								if (lrcomp[c]) {
									if ((perfection[c]) && (Math.abs(pxyr - 90) > 30)) {
										if (pxyr > 90) {
											u[c].left = true;
										} else {
											u[c].right = true;
										}
									}
								} else {
									if (Math.random() > mustland[c]) {
										u[c].left = true;
									}
								}
								oncer[c] = true;
							}
						}
					}
				}
			}
		}
	}
}
var drag = 0.05;
var velocityYaw = [], cameraFollowYaw = [];
var dominate = [];
var caught = [];
var pzy = [], pxy = [];
var speed = [];
var spinTorqueFactor = [];
var cornerVelY = [];
var cornerVelZ = [];
var cornerVelX = [];
var carIsGrounded = [];
var anyCornerGrounded = [];
var cntouch = [];
var capsized = [];
var txz = [], fxz = [], yawSpinSignA = [], yawSpinSignB = [], dcnt = [];
var skidState = [];
var pushed = [], onFlatGround = [], pl = [], pr = [], pd = [], pu = [];
var actl = [], actr = [], actu = [], actd = [];
var loop = [];
var ucomp = [], dcomp = [], lcomp = [], rcomp = [];
var uwall = [];
var lxz = [], travxy = [], travzy = [], travxz = [], trcnt = [], capcnt = [], srfcnt = [];
var rtab = [], ftab = [], btab = [], surfer = [];
var powerup = [];
var xtpower = [];
var tilt = [];
var crank = [];
var lcrank = [];

var hold = [], wall = [], lwall = [];

//var hold = [0, 0, 0, 0, 0, 0, 0], wall = [-1, -1, -1, -1, -1, -1, -1], lwall = [-1, -1, -1, -1, -1, -1, -1];

var squash = [], nbsq = [];
var hitmag = [], cntdest = [];
var dest = [];
var embos = [];
var embodir = [];
var embomag = [];
var bshft = [];
var pcleared = [];
var clear = [];
var nlaps = [];
var focus = [];
var power = [];
var missedcp = [];
var lastcolido = [];
var point = [];
var nofocus = [];
var lonorm = [];
function inishmad() {
	for (var c = 0; c < ncars; c++) {
		velocityYaw[c] = 0;
		cameraFollowYaw[c] = 0;
		dominate[c] = [];
		caught[c] = [];
		for (var i = 0; i < ncars; i++) {
			dominate[c][i] = false;
			caught[c][i] = false;
		}
		pzy[c] = 0;
		pxy[c] = 0;
		speed[c] = 0;
		cornerVelY[c] = [];
		cornerVelX[c] = [];
		cornerVelZ[c] = [];
		for (var i = 0; i < 4; i++) {
			cornerVelY[c][i] = 0;
			cornerVelX[c][i] = 0;
			cornerVelZ[c][i] = 0;
		}
		spinTorqueFactor[c] = (((Math.sqrt((car[c].keyz[0] * car[c].keyz[0]) + (car[c].keyx[0] * car[c].keyx[0])) + Math.sqrt((car[c].keyz[1] * car[c].keyz[1]) + (car[c].keyx[1] * car[c].keyx[1])) + Math.sqrt((car[c].keyz[2] * car[c].keyz[2]) + (car[c].keyx[2] * car[c].keyx[2])) + Math.sqrt((car[c].keyz[3] * car[c].keyz[3]) + (car[c].keyx[3] * car[c].keyx[3]))) / 1000) * (carDefinition.bounce[car[c].typ] - 0.3));
		carIsGrounded[c] = true;
		anyCornerGrounded[c] = true;
		cntouch[c] = 0;
		capsized[c] = false;
		txz[c] = 0;
		fxz[c] = 0;
		yawSpinSignA[c] = 1;
		yawSpinSignB[c] = 1;
		dcnt[c] = 0;
		skidState[c] = 0;
		pushed[c] = false;
		onFlatGround[c] = false;
		pl[c] = false;
		pr[c] = false;
		pd[c] = false;
		pu[c] = false;
		actl[c] = false;
		actr[c] = false;
		actu[c] = false;
		actd[c] = false;
		loop[c] = 0;
		ucomp[c] = 0;
		dcomp[c] = 0;
		lcomp[c] = 0;
		rcomp[c] = 0;
		uwall[c] = false;
		lxz[c] = 0;
		travxy[c] = 0;
		travzy[c] = 0;
		travxz[c] = 0;
		trcnt[c] = 0;
		capcnt[c] = 0;
		srfcnt[c] = 0;
		rtab[c] = false;
		ftab[c] = false;
		btab[c] = false;
		surfer[c] = false;
		powerup[c] = 0;
		xtpower[c] = 0;
		tilt[c] = 0;
		crank[c] = [];
		lcrank[c] = [];
		hold[c] = 0;
		wall[c] = -1;
		lwall[c] = -1;
		
		for (var i = 0; i < 4; i++) {
			crank[c][i] = 0;
			lcrank[c][i] = 0;
		}
		squash[c] = 0;
		nbsq[c] = 0;
		hitmag[c] = 0;
		cntdest[c] = 0;
		dest[c] = false;
		embos[c] = 0;
		embodir[c] = 0;
		embomag[c] = 0;
		bshft[c] = 0;
		pcleared[c] = cp.pcs;
		clear[c] = 0;
		nlaps[c] = 0;
		focus[c] = -1;
		power[c] = defaultPowerLevel;
		missedcp[c] = 0;
		lastcolido[c] = 0;
		nofocus[c] = false;
		point[c] = 0;
		cp.dested[c] = 0;
	}
	for (var i = 0; i < 2; i++) {
		lonorm[i] = 0;
	}
}
var onautocorrect = 0;
var flipont = false;
var _triVertX = new Float64Array(3);
var _triVertY = new Float64Array(3);
var _triVertZ = new Float64Array(3);
function drive() {
	var vertx = [0, 0, 0], verty = [0, 0, 0], vertz = [0, 0, 0];
	if (ncars != 1) {
		for (var c = 0; c < ncars; c++) {
			for (var xc = 0; xc < ncars; xc++) {
				if (xc != c) {
					colide(c, xc);
				}
			}
		}
	}
	if (onautocorrect) {
		if (capsized[0]) {
			if (anyCornerGrounded[0]) {
				if (flipont) {
					pxy[0] += 180;
					flipont = false;
				}
			} else {
				flipont = true;
			}
		}
	}
	for (var c = 0; c < ncars; c++) {//arewecapsized
		car[c].fxAlpha = 0;
		var cn = car[c].typ;
		var mlt = 1;
		var cov = 1;
		var zyinv = false,
		doublinv = false,
		spinlocate = false;
		capsized[c] = false;
		var izy = Math.abs(pzy[c]);
		while (izy > 270) {
			izy -= 360;
		}
		izy = Math.abs(izy);
		if (izy > 90) {
			zyinv = true;
		}
		var xyinv = false;
		var ixy = Math.abs(pxy[c]);
		while (ixy > 270) {
			ixy -= 360;
		}
		ixy = Math.abs(ixy);
		if (ixy > 90) {
			xyinv = true;
			cov = -1;
		}
		var keyy = -car[c].grat;
		if (zyinv) {
			if (xyinv) {
				xyinv = false;
				doublinv = true;
			} else {
				xyinv = true;
				capsized[c] = true;
			}
			mlt = -1;
		} else {
			if (xyinv) {
				capsized[c] = true;
			}
		}
		if (capsized[c]) {
			keyy = (carDefinition.flipy[cn] + squash[c]);
		}
		u[c].zyinv = zyinv;
		var xtrim = 0,
		ztrim = 0,
		ytrim = 0;
		if (carIsGrounded[c]) {
			loop[c] = 0;
		}
		if (anyCornerGrounded[c]) {
			if (loop[c] == 2 || loop[c] == -1) {
				loop[c] = -1;
				if (u[c].left) {
					pl[c] = true;
				}
				if (u[c].right) {
					pr[c] = true;
				}
				if (u[c].up) {
					pu[c] = true;
				}
				if (u[c].down) {
					pd[c] = true;
				}
			}
			ucomp[c] = 0;
			dcomp[c] = 0;
			lcomp[c] = 0;
			rcomp[c] = 0;
		}
		if (c == 0) { //setting this to 99 seems to fix stunting even more?? needs further testing
			if (!anyCornerGrounded[c]) {
				if (u[c].up) {
					if (!actu[c]) {
						if (loop[c] == 0) {
							loop[c] = 1;
						}
					}
				} else {
					actu[c] = false;
				}
				if (u[c].down) {
					if (!actd[c]) {
						if (loop[c] == 0) {
							loop[c] = 1;
						}
					}
				} else {
					actd[c] = false;
				}
				if (u[c].left) {
					if (!actl[c]) {
						if (loop[c] == 0) {
							loop[c] = 1;
						}
					}
				} else {
					actl[c] = false;
				}
				if (u[c].right) {
					if (!actr[c]) {
						if (loop[c] == 0) {
							loop[c] = 1;
						}
					}
				} else {
					actr[c] = false;
				}
			} else {
				actl[c] = true;
				actr[c] = true;
				actu[c] = true;
				actd[c] = true;
			}
		}
		if (u[c].handb) {
			if (!pushed[c]) {
				if (!anyCornerGrounded[c]) {
					if (loop[c] == 0) {
						loop[c] = 1;
						actl[c] = false;
						actr[c] = false;
						actu[c] = false;
						actd[c] = false;
					}
				} else {
					if (onFlatGround[c]) {
						pushed[c] = true;
					}
				}
			}
		} else {
			pushed[c] = false;
		}
		if (loop[0] == 1) {
			var avay = ((cornerVelY[c][0] + cornerVelY[c][1] + cornerVelY[c][2] + cornerVelY[c][3]) / 4);
			for (var i = 0; i < 4; i++) {
				cornerVelY[c][i] = avay;
			}
			loop[c] = 2;
		}
		if (!dest[c]) {
			if (loop[c] == 2) {
				if (u[c].handb || handBrakeStunt[c] || !requireHandbrakeForStunts) { //handbrake requirement
					if (!flyingCars) {
						handBrakeStunt[0] = true; //this is so if the handbrake is released, your car doesnt just freeze
						if  ((!actu[c]) || (requireHandbrakeForStunts)) {
							if (u[c].up) {
								if (ucomp[c] == 0) {
									ucomp[c] = (10 + (((-cornerVelY[c][0] * 10) + 50) / 20));
									if (ucomp[c] < 5) {
										ucomp[c] = 5;
									}
									if (ucomp[c] > 10) {
										ucomp[c] = 10;
									}
									ucomp[c] *= carDefinition.airs[cn];
								}
								if (ucomp[c] < 20) {
									ucomp[c] += (0.5 * carDefinition.airs[cn] * tpsScale);
								}
								xtrim = (-carDefinition.airc[cn] * msin(car[c].xz) * cov);
								ztrim = (carDefinition.airc[cn] * mcos(car[c].xz) * cov);
							} else {
								if (ucomp[c] != 0) {
									if (ucomp[c] > -2) {
										ucomp[c] -= (0.5 * carDefinition.airs[cn] * tpsScale);
									}
								}
							}
						}
						if  ((!actd[c]) || (requireHandbrakeForStunts)) {
							if (u[c].down) {
								if (dcomp[c] == 0) {
									dcomp[c] = (10 + (((-cornerVelY[c][0] * 10) + 50) / 20));
									if (dcomp[c] < 5) {
										dcomp[c] = 5;
									}
									if (dcomp[c] > 10) {
										dcomp[c] = 10;
									}
									dcomp[c] *= carDefinition.airs[cn];
								}
								if (dcomp[c] < 20) {
									dcomp[c] += (0.5 * carDefinition.airs[cn] * tpsScale);
								}
								ytrim = (carDefinition.airc[cn]);
							} else {
								if (dcomp[c] != 0) {
									if (ucomp[c] > -2) {
										dcomp[c] -= (0.5 * carDefinition.airs[cn] * tpsScale);
									}
								}
							}
						}
						if  ((!actl[c]) || (requireHandbrakeForStunts)) {
							if (u[c].left) {
								if (lcomp[c] == 0) {
									lcomp[c] = 5;
								}
								if (lcomp[c] < 20) {
									lcomp[c] += (2 * carDefinition.airs[cn] * tpsScale);
								}
								xtrim = (carDefinition.airc[cn] * mcos(car[c].xz) * mlt);
								ztrim = (carDefinition.airc[cn] * msin(car[c].xz) * mlt);
							} else {
								if (lcomp[c] > 0) {
									lcomp[c] -= (2 * carDefinition.airs[cn] * tpsScale);
								}
							}
						}
						if  ((!actr[c]) || (requireHandbrakeForStunts)) {
							if (u[c].right) {
								if (rcomp[c] == 0) {
									rcomp[c] = 5;
								}
								if (rcomp[c] < 20) {
									rcomp[c] += (2 * carDefinition.airs[cn] * tpsScale);
								}
								xtrim = (-carDefinition.airc[cn] * mcos(car[c].xz) * mlt);
								ztrim = (-carDefinition.airc[cn] * msin(car[c].xz) * mlt);
							} else {
								if (rcomp[c] > 0) {
									rcomp[c] -= (2 * carDefinition.airs[cn] * tpsScale);
								}
							}
							pzy[c] -= ((dcomp[c] - ucomp[c]) * mcos(pxy[c]) * physicsMultiplier);
							if (zyinv) {
								car[c].xz -= ((dcomp[c] - ucomp[c]) * msin(pxy[c]) * physicsMultiplier);
							} else {
								car[c].xz += ((dcomp[c] - ucomp[c]) * msin(pxy[c]) * physicsMultiplier);
							}
							pxy[c] += ((rcomp[c] - lcomp[c]) * physicsMultiplier);
						}
					}
					if ((flyingCars) || (carsCanFly) && (u[0].airShift)) {
						flyingCars = true;
						if  ((!actu[c]) || (requireHandbrakeForStunts)) {
							handBrakeStunt[c] = true; //this is so if the handbrake is released, your car doesnt just freeze
							onFlatGround[c] = true;
							anyCornerGrounded[c] = true;
							carIsGrounded[c] = true;
							capsized[c] = true;
							
							ucomp[c] = 0;
							dcomp[c] = 0;
							lcomp[c] = 0;
							rcomp[c] = 0;
							
							var pzyr = (pzy[0] + 90);
							while (pzyr < 0) {
								pzyr += 360;
							}
							while (pzyr > 180) {
								pzyr -= 360;
							}
							pzyr = Math.abs(pzyr);
							var pxyr = (pxy[0] + 90);
							if (u[c].zyinv) {
								pxyr += 180;
							}
							while (pxyr < 0) {
								pxyr += 360;
							}
							while (pxyr > 180) {
								pxyr -= 360;
							}
							pxyr = Math.abs(pxyr);
							
							if (u[c].onlyArrowUp) {
								dcomp[c] = 0;
								ucomp[c] = 10;
							}
							if (u[c].onlyArrowDown) {
								ucomp[c] = 0;
								dcomp[c] = 10;
							}
							if ((u[c].onlyArrowDown) && (u[c].onlyArrowUp)) {
								ucomp[c] = 0;
								dcomp[c] = 0;
								speed[c] += (carDefinition.handb[cn] * physicsMultiplier);
							}
							if (u[c].handb) {
								speed[c] -= (carDefinition.handb[cn] * physicsMultiplier);
							}
							if (u[c].onlyArrowLeft) {
								rcomp[c] = 0
								lcomp[c] = 10;
							}
							if (u[c].onlyArrowRight) {
								lcomp[c] = 0;
								rcomp[c] = 10;
							}
							
							//special vertical stabiliser emulation?
							
							if ((u[c].up) && (!u[c].down)) {
								//dcomp[c] = 0;
								//ucomp[c] = 10;
							}
							if ((u[c].down) && (!u[c].up)) {
								//ucomp[c] = 0
								//dcomp[c] = 10;
							}
							if ((u[c].down) && (u[c].up)) {
								//speed[c] += (carDefinition.handb[cn] * m);
							}
							if (u[c].onlyWASDLeft) {
								capsized[c] = false;
								if (pxyr < 0) {
									pr[c] = false;
									pl[c] = true;
								} else {
									pl[c] = false;
									pr[c] = true;
								}
							}
							if (u[c].onlyWASDRight) {
								capsized[c] = false;
								if (pxyr < 0) {
									pl[c] = true;
									pr[c] = false;
								} else {
									pr[c] = true;
									pl[c] = false;
								}
							}
							
							pzy[c] -= ((dcomp[c] - ucomp[c]) * mcos(pxy[c]) * physicsMultiplier);
							if (zyinv) {
								car[c].xz -= ((dcomp[c] - ucomp[c]) * msin(pxy[c]) * physicsMultiplier);
							} else {
								car[c].xz += ((dcomp[c] - ucomp[c]) * msin(pxy[c]) * physicsMultiplier);
							}
							pxy[c] += ((rcomp[c] - lcomp[c]) * physicsMultiplier);
						}
					}
					
				}
			} else {
				var upower = power[c];
				if (upower < 40) {
					upower = 40;
				}
				if (u[c].down) {
					if (speed[c] > 0) {
						speed[c] -= ((carDefinition.handb[cn] / 2) * physicsMultiplier);
					} else {
						var sw = 0;
						for (var i = 0; i < 2; i++) {
							if (speed[c] <=  - ((carDefinition.swits[cn][i] / 2) + (upower * carDefinition.swits[cn][i] / 196))) {
								sw++;
							}
						}
						if (sw != 2) {
							speed[c] -= (((carDefinition.acelf[cn][sw] / 2) + (upower * carDefinition.acelf[cn][sw] / 196)) * physicsMultiplier);
						} else {
							speed[c] =  - (((carDefinition.swits[cn][1] / 2) + (upower * carDefinition.swits[cn][1] / 196)));
						}
					}
				}
				if (u[c].up) {
					if (speed[c] < 0) {
						speed[c] += (carDefinition.handb[cn] * physicsMultiplier);
					} else {
						var sw = 0;
						for (var i = 0; i < 3; i++) {
							if (speed[c] >= ((carDefinition.swits[cn][i] / 2) + (upower * carDefinition.swits[cn][i] / 196))) {
								sw++;
							}
						}
						if (sw != 3) {
							speed[c] += (((carDefinition.acelf[cn][sw] / 2) + (upower * carDefinition.acelf[cn][sw] / 196)) * physicsMultiplier);
						} else {
							speed[c] = ((carDefinition.swits[cn][2] / 2) + (upower * carDefinition.swits[cn][2] / 196));
						}
					}
				}
				if (u[c].handb) {
					if (Math.abs(speed[c]) > carDefinition.handb[cn]) {
						if (speed[c] < 0) {
							speed[c] += (carDefinition.handb[cn] * physicsMultiplier);
						} else {
							speed[c] -= (carDefinition.handb[cn] * physicsMultiplier);
						}
					}
				}
				if (loop[c] == 0) {
					handBrakeStunt[c] = false; //this has to be when the car is driving on the road?
					flyingCars = false;
				}
				if (loop[c] == -1) {
					if (car[c].y > 15) {
						if (u[c].left) {
							if (!pl[c]) {
								if (lcomp[c] == 0) {
									lcomp[c] = (5 * carDefinition.airs[cn]);
								}
								if (lcomp[c] < 20) {
									lcomp[c] += (2 * carDefinition.airs[cn]);
								}
							}
						} else {
							if (lcomp[c] > 0) {
								lcomp[c] -= (2 * carDefinition.airs[cn]);
							}
							pl[c] = false;
						}
						if (u[c].right) {
							if (!pr[c]) {
								if (rcomp[c] == 0) {
									rcomp[c] = (5 * carDefinition.airs[cn]);
								}
								if (rcomp[c] < 20) {
									rcomp[c] += (2 * carDefinition.airs[cn]);
								}
							}
						} else {
							if (rcomp[c] > 0) {
								rcomp[c] -= (2 * carDefinition.airs[cn]);
							}
							pr[c] = false;
						}
						if (u[c].up) {
							if (!pu[c]) {
								if (ucomp[c] == 0) {
									ucomp[c] = (5 * carDefinition.airs[cn]);
								}
								if (ucomp[c] < 20) {
									ucomp[c] += (2 * carDefinition.airs[cn]);
								}
							}
						} else {
							if (ucomp[c] > 0) {
								ucomp[c] -= (2 * carDefinition.airs[cn]);
							}
							pu[c] = false;
						}
						if (u[c].down) {
							if (!pd[c]) {
								if (dcomp[c] == 0) {
									dcomp[c] = (5 * carDefinition.airs[cn]);
								}
								if (dcomp[c] < 20) {
									dcomp[c] += (2 * carDefinition.airs[cn]);
								}
							}
						} else {
							if (dcomp[c] > 0) {
								dcomp[c] -= (2 * carDefinition.airs[cn]);
							}
							pd[c] = false;
						}
						pzy[c] -= ((dcomp[c] - ucomp[c]) * mcos(pxy[c]) * physicsMultiplier);
						if (zyinv) {
							car[c].xz -= ((dcomp[c] - ucomp[c]) * msin(pxy[c]) * physicsMultiplier);
						} else {
							car[c].xz += ((dcomp[c] - ucomp[c]) * msin(pxy[c]) * physicsMultiplier);
						}
						pxy[c] += ((rcomp[c] - lcomp[c]) * physicsMultiplier);
					}
				}
			}
		}
		var wrots = (200 * speed[c] / (154 * carDefinition.simag[cn]));
		car[c].wzy -= (wrots * physicsMultiplier);
		if (car[c].wzy < -360) {
			car[c].wzy += 360;
		}
		if (car[c].wzy > 360) {
			car[c].wzy -= 360;
		}
		if (u[c].left) {
			car[c].wxz -= (carDefinition.turn[cn] * physicsMultiplier);
			if (car[c].wxz < -36) {
				car[c].wxz = -36;
			}
		}
		if (u[c].right) {
			car[c].wxz += (carDefinition.turn[cn] * physicsMultiplier);
			if (car[c].wxz > 36) {
				car[c].wxz = 36;
			}
		}
		if ((car[c].wxz != 0) && (!u[c].left) && (!u[c].right)) {
			if (Math.abs(speed[c]) < 1) {
				if (Math.abs(car[c].wxz) <= physicsMultiplier) {
					car[c].wxz = 0;
				}
				if (car[c].wxz > 0) {
					car[c].wxz -= physicsMultiplier;
				}
				if (car[c].wxz < 0) {
					car[c].wxz += physicsMultiplier;
				}
			} else {
				if (Math.abs(car[c].wxz) < (carDefinition.turn[cn] * 2 * physicsMultiplier)) {
					car[c].wxz = 0;
				}
				if (car[c].wxz > 0) {
					car[c].wxz -= (carDefinition.turn[cn] * 2 * physicsMultiplier);
				}
				if (car[c].wxz < 0) {
					car[c].wxz += (carDefinition.turn[cn] * 2 * physicsMultiplier);
				}
			}
		}
		var divt = (36 / (speed[c] * speed[c]));
		if (divt < 5) {
			divt = 5;
		}
		if (speed[c] < 0) {
			divt = -divt;
		}
		if (anyCornerGrounded[c]) {
			if (!capsized[c]) {
				if (!u[c].handb) {
					fxz[c] = ((car[c].wxz / (divt * 3)) * physicsMultiplier);
				} else {
					fxz[c] = ((car[c].wxz / divt) * physicsMultiplier);
				}
				car[c].xz += ((car[c].wxz / divt) * physicsMultiplier);
			}
			anyCornerGrounded[c] = false;
			onFlatGround[c] = false;
		} else {
			car[c].xz += fxz[c];
		}
		if ((speed[c] > 3) || (speed[c] < -7) || (flyingCars)) {
			while (Math.abs(velocityYaw[c] - cameraFollowYaw[c]) > 180) {
				if (cameraFollowYaw[c] > velocityYaw[c]) {
					cameraFollowYaw[c] -= 360;
				} else {
					if (cameraFollowYaw[c] < velocityYaw[c]) {
						cameraFollowYaw[c] += 360;
					}
				}
			}
			if (Math.abs(velocityYaw[c] - cameraFollowYaw[c]) < 30) {
				cameraFollowYaw[c] += ((velocityYaw[c] - cameraFollowYaw[c]) / 4) * tpsScale;
			} else {
				if (cameraFollowYaw[c] > velocityYaw[c]) {
					cameraFollowYaw[c] -= (10 * physicsMultiplier);
				}
				if (cameraFollowYaw[c] < velocityYaw[c]) {
					cameraFollowYaw[c] += (10 * physicsMultiplier);
				}
			}
		}
		var kx = [];
		var kz = [];
		var ky = [];
		for (var i = 0; i < 4; i++) {
			kx[i] = (car[c].keyx[i] + car[c].x);
			ky[i] = (keyy + car[c].y);
			kz[i] = (car[c].z + car[c].keyz[i]);
			cornerVelY[c][i] -= (gravity * physicsMultiplier); //gravity!! 
		}
		rotate(kx, ky, car[c].x, car[c].y, pxy[c], 4);
		rotate(ky, kz, car[c].y, car[c].z, pzy[c], 4);
		rotate(kx, kz, car[c].x, car[c].z, car[c].xz, 4);
		
		var rkxAvg = (kx[0] + kx[1] + kx[2] + kx[3]) * 0.25;
		var rkyAvg = (ky[0] + ky[1] + ky[2] + ky[3]) * 0.25;
		var rkzAvg = (kz[0] + kz[1] + kz[2] + kz[3]) * 0.25;
		
		var wastouch = false;
		var arch = 0;
		var avnx = ((cornerVelX[c][0] + cornerVelX[c][1] + cornerVelX[c][2] + cornerVelX[c][3]) / 4);
		var avnz = ((cornerVelZ[c][0] + cornerVelZ[c][1] + cornerVelZ[c][2] + cornerVelZ[c][3]) / 4);
		for (var i = 0; i < 4; i++) {
			if ((cornerVelX[c][i] - avnx) > 20) {
				cornerVelX[c][i] = (20 + avnx);
			}
			if ((cornerVelX[c][i] - avnx) < -20) {
				cornerVelX[c][i] = (avnx - 20);
			}
			if ((cornerVelZ[c][i] - avnz) > 20) {
				cornerVelZ[c][i] = (20 + avnz);
			}
			if ((cornerVelZ[c][i] - avnz) < -20) {
				cornerVelZ[c][i] = (avnz - 20);
			}
		}
		for (var i = 0; i < 4; i++) {
			ky[i] += (cornerVelY[c][i] * physicsMultiplier);
			kx[i] += (((cornerVelX[c][0] + cornerVelX[c][1] + cornerVelX[c][2] + cornerVelX[c][3]) / 4) * physicsMultiplier);
			kz[i] += (((cornerVelZ[c][0] + cornerVelZ[c][1] + cornerVelZ[c][2] + cornerVelZ[c][3]) / 4) * physicsMultiplier);
		}
		var surfaceType = 1;
		var ontsprk = false;
		for (var o = 0; o < nb; o++) {
			if (build[obo[o].typ].skid != -1) {
				var bx = (obo[o].x + (build[obo[o].typ].bx * obo[o].mat[0]) + (build[obo[o].typ].bz * obo[o].mat[8]));
				var sx = (obo[o].x + (build[obo[o].typ].sx * obo[o].mat[0]) + (build[obo[o].typ].sz * obo[o].mat[8]));
				var bz = (obo[o].z + (build[obo[o].typ].bz * obo[o].mat[10]) + (build[obo[o].typ].bx * obo[o].mat[2]));
				var sz = (obo[o].z + (build[obo[o].typ].sz * obo[o].mat[10]) + (build[obo[o].typ].sx * obo[o].mat[2]));
				var intr = 0;
				if (bx > sx) {
					if ((car[c].x > sx) && (car[c].x < bx)) {
						intr++;
					}
				} else {
					if ((car[c].x > bx) && (car[c].x < sx)) {
						intr++;
					}
				}
				if (bz > sz) {
					if ((car[c].z > sz) && (car[c].z < bz)) {
						intr++;
					}
				} else {
					if ((car[c].z > bz) && (car[c].z < sz)) {
						intr++;
					}
				}
				if (intr == 2) {
					surfaceType = build[obo[o].typ].skid;
					ontsprk = true;
				}
			}
		}
		if (carIsGrounded[c]) {
			var turnDelta = Math.abs(txz[c] - car[c].xz) / tpsScale;
			var ugrip = carDefinition.grip[cn];
			ugrip -= ((turnDelta * speed[c]) / 250);
			if (u[c].handb) {
				ugrip -= (turnDelta * 4);
			}
			if (ugrip < carDefinition.grip[cn]) {
				if (skidState[c] != 2) {
					skidState[c] = 1;
				}
				speed[c] -= ((speed[c] / 100) * physicsMultiplier);
			} else {
				if (skidState[c] == 1) {
					skidState[c] = 2;
				}
			}
			if (surfaceType == 1) {
				ugrip *= 0.75;
			}
			if (surfaceType == 2) {
				ugrip *= 0.55;
			}
			var motorx =  - (speed[c] * msin(car[c].xz) * mcos(pzy[c]));
			var motorz = (speed[c] * mcos(car[c].xz) * mcos(pzy[c]));
			var motory =  - (speed[c] * msin(pzy[c]));
			if (!flyingCars) {
				if (capsized[c] || dest[c] || cp.haltall) {
					motorx = 0;
					motorz = 0;
					motory = 0;
					ugrip = (carDefinition.grip[cn] / 5);
					if (speed[c] > 0) {
						speed[c] -= (0.2 * physicsMultiplier);
					} else {
						speed[c] += (0.2 * physicsMultiplier);
					}
				}
			}
			if (Math.abs(speed[c]) > drag) {
				if (speed[c] > 0) {
					speed[c] -= (drag * physicsMultiplier);
				} else {
					speed[c] += (drag * physicsMultiplier);
				}
			} else {
				speed[c] = 0;
			}
			if (cn == 10) {
				if (ugrip < 0.5) {
					ugrip = 0.5;
				}
			}
			if (ugrip < 0.1) {
				ugrip = 0.1;
			}
			var avcx = 0,
			avcz = 0;
			for (var i = 0; i < 4; i++) {
				if (Math.abs(cornerVelX[c][i] - motorx) > (ugrip * physicsMultiplier)) {
					if (cornerVelX[c][i] < motorx) {
						cornerVelX[c][i] += (ugrip * physicsMultiplier);
					} else {
						cornerVelX[c][i] -= (ugrip * physicsMultiplier);
					}
				} else {
					cornerVelX[c][i] = motorx;
				}
				if (Math.abs(cornerVelZ[c][i] - motorz) > (ugrip * physicsMultiplier)) {
					if (cornerVelZ[c][i] < motorz) {
						cornerVelZ[c][i] += (ugrip * physicsMultiplier);
					} else {
						cornerVelZ[c][i] -= (ugrip * physicsMultiplier);
					}
				} else {
					cornerVelZ[c][i] = motorz;
				}
				if (Math.abs(cornerVelY[c][i] - motory) > (ugrip * physicsMultiplier)) {
					if (cornerVelY[c][i] < motory) {
						cornerVelY[c][i] += (ugrip * physicsMultiplier);
					} else {
						cornerVelY[c][i] -= (ugrip * physicsMultiplier);
					}
				} else {
					cornerVelY[c][i] = motory;
				}
				if (frgm >= physicsMultiplier) {
					if (ugrip < carDefinition.grip[cn]) {
						if (txz[c] != car[c].xz) {
							dcnt[c]++;
						} else {
							if (dcnt[c] != 0) {
								dcnt[c] = 0;
							}
						}
						if ((dcnt[c] > (40 * ugrip / carDefinition.grip[cn])) || (capsized[c])) {
							var mag = 1;
							if (surfaceType != 0) {
								mag = 1.2;
							}
							if (Math.random() > 0.65) {
								dustup(surfaceType, c, i, kx[i], ky[i], kz[i], cornerVelX[c][i], cornerVelZ[c][i], (mag * carDefinition.simag[cn]), tilt[c], ((capsized[c]) && (carIsGrounded[c])));
								if ((c == 0) && (!capsized[c])) { //capsized noskid
									skidsnd(surfaceType, ontsprk, Math.sqrt((cornerVelX[c][i] * cornerVelX[c][i]) + (cornerVelZ[c][i] * cornerVelZ[c][i])));
								}
							}
						} else {
							if (surfaceType == 1) {
								if (Math.random() > 0.8) {
									dustup(surfaceType, c, i, kx[i], ky[i], kz[i], cornerVelX[c][i], cornerVelZ[c][i], (1.1 * carDefinition.simag[cn]), tilt[c], ((capsized[c]) && (carIsGrounded[c])));
								}
							}
							if (surfaceType == 2) {
								if (Math.random() > 0.6) {
									dustup(surfaceType, c, i, kx[i], ky[i], kz[i], cornerVelX[c][i], cornerVelZ[c][i], (1.15 * carDefinition.simag[cn]), tilt[c], ((capsized[c]) && (carIsGrounded[c])));
								}
							}
						}
					} else {
						if (dcnt[c] != 0) {
							dcnt[c] -= 2;
							if (dcnt[c] < 0) {
								dcnt[c] = 0;
							}
						}
					}
				}
				avcx += cornerVelX[c][i];
				avcz += cornerVelZ[c][i];
			}
			txz[c] = car[c].xz;
			if (avcx > 0) {
				mlt = -1;
			} else {
				mlt = 1;
			}
			if (avcx != 0 || avcz != 0) {
				arch = (avcz / Math.sqrt(((avcx * avcx) + (avcz * avcz))));
			} else {
				arch = 0;
			}
			velocityYaw[c] = ((Math.acos(arch) / 0.017453292519943295) * mlt);
			if (skidState[c] == 2) {
				if (!capsized[c]) {
					avcx = (avcx / 4);
					avcz = (avcz / 4);
					if (doublinv) {
						speed[c] =  - (Math.sqrt((avcx * avcx) + (avcz * avcz)) * mcos(velocityYaw[c] - car[c].xz));
					} else {
						speed[c] = (Math.sqrt((avcx * avcx) + (avcz * avcz)) * mcos(velocityYaw[c] - car[c].xz));
					}
				}
				skidState[c] = 0;
			}
			if ((capsized[c]) && (avcx == 0) && (avcz == 0)) {
				surfaceType = 0;
			}
			carIsGrounded[c] = false;
			wastouch = true;
		} else {
			if (skidState[c] != 2) {
				skidState[c] = 2;
			}
		}
		var ntr = 0;
		var sprkon = [];
		var onorm = [0, 0];
		var gndEps = 0.05 * tpsScale * tpsScale;
		for (var i = 0; i < 4; i++) {
			sprkon[i] = 0;
			if (ky[i] < -gndEps) { //touching ground level!
				ntr++;
				anyCornerGrounded[c] = true;
				onFlatGround[c] = true;
				if (!wastouch) {
					if (cornerVelY[c][i] != -0.7) {
						var mag = (cornerVelY[c][i] / 33.33);
						if (mag > 0.3) {
							mag = 0.3;
						}
						if (surfaceType == 0) {
							mag += 1.1;
						} else {
							mag += 1.2;
						}
						dustup(surfaceType, c, i, kx[i], ky[i], kz[i], cornerVelX[c][i], cornerVelZ[c][i], (mag * carDefinition.simag[cn]), 0, ((capsized[c]) && (carIsGrounded[c])));
					}
				}
				ky[i] = 0; //ground level!
				var bmac = (Math.abs(msin(pxy[c])) + Math.abs(msin(pzy[c])));
				bmac = (bmac / 3);
				if (bmac > 0.4) {
					bmac = 0.4;
				}
				bmac += carDefinition.bounce[cn];
				if (bmac < 1.1) {
					bmac = 1.1;
				}
				regn(2, i, Math.abs((cornerVelY[c][i] * bmac)), c);
				if (cornerVelY[c][i] < 0) {
					if (Math.abs(cornerVelY[c][i]) <= (gravity * physicsMultiplier * 1.5)) {
						cornerVelY[c][i] = 0;
					} else {
						cornerVelY[c][i] += Math.abs((cornerVelY[c][i] * bmac));
					}
				}
				if (capsized[c]) {
					if ((ontsprk) && (surfaceType == 0 || surfaceType == 1)) {
						sprkon[i] = 1;
					} else {
						sprkon[i] = 2;
					}
				}
				onorm[Math.floor(i * 0.5)] = 1;
			}
		}
		var zboundr = (Math.abs(carDefinition.boundr[cn] * car[c].mat[10]) + Math.abs(2 * car[c].mat[8]));
		var xboundr = (Math.abs(carDefinition.boundr[cn] * car[c].mat[8]) + Math.abs(2 * car[c].mat[10]));
		var ntron = 0;
		for (var o = 0; o < nb; o++) {
			var ntroff = 0;
			var ntrt = 0;
			if (build[obo[o].typ].intershad || build[obo[o].typ].interact) {
				if ((Math.abs(car[c].x - obo[o].x) < (build[obo[o].typ].colrad + carobj[cn].colrad)) && (Math.abs(car[c].y - obo[o].y) < (build[obo[o].typ].colrad + carobj[cn].colrad)) && (Math.abs(car[c].z - obo[o].z) < (build[obo[o].typ].colrad + carobj[cn].colrad))) {
					build[obo[o].typ].x = obo[o].x;
					build[obo[o].typ].y = obo[o].y;
					build[obo[o].typ].z = obo[o].z;
					build[obo[o].typ].mat = obo[o].mat;
					var rad = build[obo[o].typ];
					var cancelbnd = false;
					if (obo[o].typ == 33 || obo[o].typ == 34) {
						cancelbnd = true;
					}
					if ((obo[o].typ == 46 || obo[o].typ == 47) && (car[c].y > 70)) {
						cancelbnd = true;
					}
					if ((obo[o].typ == 50 || obo[o].typ == 48) && (car[c].y > 140)) {
						cancelbnd = true;
					}
					if ((obo[o].typ == 49) && (car[c].y > 280)) {
						cancelbnd = true;
					}
					if ((obo[o].typ == 51) && (car[c].y > 310)) {
						cancelbnd = true;
					}
					if ((obo[o].typ == 40) && (car[c].y > 100)) {
						cancelbnd = true;
					}
					var cancelpln = false;
					if (obo[o].typ == 1) {
						cancelpln = true;
					}
					for (var k = 0; k < 4; k++) {
						if ((Math.abs(kx[k] - obo[o].x) < obo[o].bx) && (Math.abs(kz[k] - obo[o].z) < obo[o].bz) && (Math.abs(ky[k] - obo[o].y) < obo[o].by)) {
							var normx = 0,
							normy = 0,
							normz = 0;
							for (var i = 0; i < (rad.ni / 3); i++) {
								var vertx = _triVertX;
								var verty = _triVertY;
								var vertz = _triVertZ;
								for (var v = 0; v < 3; v++) {
									var vp = rad.tri[((i * 9) + (v * 3))];
									vertx[v] = ( - (rad.vrt[(vp * 3)] * rad.mat[0]) + (rad.vrt[((vp * 3) + 2)] * rad.mat[8]));
									verty[v] = rad.vrt[((vp * 3) + 1)];
									vertz[v] = ((rad.vrt[((vp * 3) + 2)] * rad.mat[10]) - (rad.vrt[(vp * 3)] * rad.mat[2]));
								}
								var vp = rad.tri[((i * 9) + 1)];
								var nx = rad.nrm[(vp * 3)];
								var ny = rad.nrm[((vp * 3) + 1)];
								var nz = rad.nrm[((vp * 3) + 2)];
								var n_len = Math.sqrt(nx * nx + ny * ny + nz * nz);
								if (n_len > 1e-5) {
									nx /= n_len;
									ny /= n_len;
									nz /= n_len;
								}
								normx = ( - (nx * rad.mat[0]) + (nz * rad.mat[8]));
								normy = ny;
								normz = ((nz * rad.mat[10]) - (nx * rad.mat[2]));
								var crx = (kx[k] - rad.x);
								var cry = ((ky[k] + 7) - rad.y);
								var crz = (kz[k] - rad.z);
								if ((Math.abs(normy) < rad.wallNormalThreshold) && (!cancelbnd)) {
									var bncbth = false;
									if (!rad.interact) {
										if (obo[o].typ != 39) {
											var verlow = 10000;
											for (var j = 0; j < 3; j++) {
												if (verty[j] < verlow) {
													verlow = verty[j];
												}
											}
											for (var j = 0; j < 3; j++) {
												if (Math.abs(verty[j] - verlow) < 2) {
													verty[j] -= 100;
												}
											}
										} else {
											if (i == 43) {
												if (Math.abs(normz) == 1) {
													vertx[0] = -vertx[1];
													vertx[2] = -vertx[1];
													for (var j = 0; j < 3; j++) {
														vertz[j] *= 1;
													}
													verty[0] += 50;
													verty[1] = -10;
													verty[2] = -10;
												}
												if (Math.abs(normx) == 1) {
													vertz[0] = -vertz[1];
													vertz[2] = -vertz[1];
													for (var j = 0; j < 3; j++) {
														vertx[j] *= 1;
													}
													verty[0] += 50;
													verty[1] = -10;
													verty[2] = -10;
												}
												bncbth = true;
											}
											if (i == 44) {
												if (Math.abs(normz) == 1) {
													vertx[1] = -vertx[0];
													for (var j = 0; j < 3; j++) {
														vertz[j] *= 1;
													}
													verty[1] += 50;
													verty[2] += 50;
													verty[0] = -10;
												}
												if (Math.abs(normx) == 1) {
													vertz[1] = -vertz[0];
													for (var j = 0; j < 3; j++) {
														vertx[j] *= 1;
													}
													verty[1] += 50;
													verty[2] += 50;
													verty[0] = -10;
												}
												bncbth = true;
											}
										}
									}
									if (Math.abs(normz) > Math.abs(normx)) {
										var areaOrig = Math.abs(((vertx[1] - vertx[0]) * (verty[2] - verty[0])) - ((vertx[2] - vertx[0]) * (verty[1] - verty[0])));
										var area1 = Math.abs(((vertx[0] - crx) * (verty[1] - cry)) - ((vertx[1] - crx) * (verty[0] - cry)));
										var area2 = Math.abs(((vertx[1] - crx) * (verty[2] - cry)) - ((vertx[2] - crx) * (verty[1] - cry)));
										var area3 = Math.abs(((vertx[2] - crx) * (verty[0] - cry)) - ((vertx[0] - crx) * (verty[2] - cry)));
										if ((area1 + area2 + area3) <= (areaOrig + 10)) {
											var fct = 0;
											if ((verty[0] - verty[1]) != 0) {
												fct = ((ky[k] - (verty[1] + rad.y)) / (verty[0] - verty[1]));
											} else {
												fct = 0;
											}
											var lx = (vertx[1] + ((vertx[0] - vertx[1]) * fct));
											var lz = (vertz[1] + ((vertz[0] - vertz[1]) * fct));
											if ((verty[0] - verty[2]) != 0) {
												fct = ((ky[k] - (verty[2] + rad.y)) / (verty[0] - verty[2]));
											} else {
												fct = 0;
											}
											var tx = (vertx[2] + ((vertx[0] - vertx[2]) * fct));
											var tz = (vertz[2] + ((vertz[0] - vertz[2]) * fct));
											if ((tx - lx) != 0) {
												fct = ((kx[k] - (lx + rad.x)) / (tx - lx));
											} else {
												fct = 0;
											}
											var colz = ((lz + rad.z) + ((tz - lz) * fct));
											if ((obo[o].bnd[0] != 1) && (normz > 0) && (kz[k] < (colz + zboundr)) && (kz[k] > (colz + zboundr - rad.wallDepthTolerance)) && (cornerVelZ[c][k] <= 1.2 || bncbth)) {
												for (var j = 0; j < 4; j++) {
													if (k != j) {
														if (kz[j] >= (colz + zboundr)) {
															kz[j] -= (kz[k] - (colz + zboundr));
														}
													}
												}
												kz[k] = (colz + zboundr);
												if (frgm >= physicsMultiplier) {
													crank[c][k]++;
													if (crank[c][k] > 2) {
														sprks(cn, kx[k], ky[k], (kz[k] - zboundr), cornerVelX[c][k], cornerVelY[c][k], cornerVelZ[c][k], 2);
														if (c == 0) {
															scrapesnd(cornerVelX[c][k], cornerVelY[c][k], cornerVelZ[c][k]);
														}
													}
												}
												var bmac = (Math.abs(mcos(pxy[c])) + Math.abs(mcos(pzy[c])));
												bmac = (bmac / 4);
												if (bmac > 0.3) {
													bmac = 0.3;
												}
												if (wastouch) {
													bmac = 0;
												}
												bmac += (carDefinition.bounce[cn] - 0.2);
												if (bmac < 1.1) {
													bmac = 1.1;
												}
												regn(1, k, Math.abs((cornerVelZ[c][k] * bmac * rad.dam)), c);
												if (cornerVelZ[c][k] <= 0) {
													cornerVelZ[c][k] += Math.abs((cornerVelZ[c][k] * bmac));
												}
												skidState[c] = 2;
												spinlocate = true;
												uwall[c] = true;
												if ((obo[o].typ != 35) && (obo[o].typ != 36) && (obo[o].typ != 39 || cp.stage == 13) && (obo[o].typ != 20 || cp.stage != 14) && (obo[o].typ != 1 || cp.stage != 16)) {
													wall[c] = o;
												}
											}
											if ((obo[o].bnd[1] != 1) && (normz < 0) && (kz[k] > (colz - zboundr)) && (kz[k] < (colz - zboundr + rad.wallDepthTolerance)) && (cornerVelZ[c][k] >= -1.2 || bncbth)) {
												for (var j = 0; j < 4; j++) {
													if (k != j) {
														if (kz[j] <= (colz - zboundr)) {
															kz[j] -= (kz[k] - (colz - zboundr));
														}
													}
												}
												kz[k] = (colz - zboundr);
												if (frgm >= physicsMultiplier) {
													crank[c][k]++;
													if (crank[c][k] > 2) {
														sprks(cn, kx[k], ky[k], (kz[k] + zboundr), cornerVelX[c][k], cornerVelY[c][k], cornerVelZ[c][k], 2);
														if (c == 0) {
															scrapesnd(cornerVelX[c][k], cornerVelY[c][k], cornerVelZ[c][k]);
														}
													}
												}
												var bmac = (Math.abs(mcos(pxy[c])) + Math.abs(mcos(pzy[c])));
												bmac = (bmac / 4);
												if (bmac > 0.3) {
													bmac = 0.3;
												}
												if (wastouch) {
													bmac = 0;
												}
												bmac += (carDefinition.bounce[cn] - 0.2);
												if (bmac < 1.1) {
													bmac = 1.1;
												}
												regn(1, k, -Math.abs((cornerVelZ[c][k] * bmac * rad.dam)), c);
												if (cornerVelZ[c][k] >= 0) {
													cornerVelZ[c][k] -= Math.abs((cornerVelZ[c][k] * bmac));
												}
												skidState[c] = 2;
												spinlocate = true;
												uwall[c] = true;
												if ((obo[o].typ != 35) && (obo[o].typ != 36) && (obo[o].typ != 39 || cp.stage == 13) && (obo[o].typ != 20 || cp.stage != 14) && (obo[o].typ != 1 || cp.stage != 16)) {
													wall[c] = o;
												}
											}
										}
									} else {
										var areaOrig = Math.abs(((verty[1] - verty[0]) * (vertz[2] - vertz[0])) - ((verty[2] - verty[0]) * (vertz[1] - vertz[0])));
										var area1 = Math.abs(((verty[0] - cry) * (vertz[1] - crz)) - ((verty[1] - cry) * (vertz[0] - crz)));
										var area2 = Math.abs(((verty[1] - cry) * (vertz[2] - crz)) - ((verty[2] - cry) * (vertz[1] - crz)));
										var area3 = Math.abs(((verty[2] - cry) * (vertz[0] - crz)) - ((verty[0] - cry) * (vertz[2] - crz)));
										if ((area1 + area2 + area3) <= (areaOrig + 10)) {
											var fct = 0;
											if ((vertz[0] - vertz[1]) != 0) {
												fct = ((kz[k] - (vertz[1] + rad.z)) / (vertz[0] - vertz[1]));
											} else {
												fct = 0;
											}
											var lx = (vertx[1] + ((vertx[0] - vertx[1]) * fct));
											var ly = (verty[1] + ((verty[0] - verty[1]) * fct));
											if ((vertz[0] - vertz[2]) != 0) {
												fct = ((kz[k] - (vertz[2] + rad.z)) / (vertz[0] - vertz[2]));
											} else {
												fct = 0;
											}
											var tx = (vertx[2] + ((vertx[0] - vertx[2]) * fct));
											var ty = (verty[2] + ((verty[0] - verty[2]) * fct));
											if ((ty - ly) != 0) {
												fct = ((ky[k] - (ly + rad.y)) / (ty - ly));
											} else {
												fct = 0;
											}
											var colx = ((lx + rad.x) + ((tx - lx) * fct));
											if ((obo[o].bnd[2] != 1) && (normx > 0) && (kx[k] < (colx + xboundr)) && (kx[k] > (colx + xboundr - rad.wallDepthTolerance)) && (cornerVelX[c][k] <= 1.2 || bncbth)) {
												for (var j = 0; j < 4; j++) {
													if (k != j) {
														if (kx[j] >= (colx + xboundr)) {
															kx[j] -= (kx[k] - (colx + xboundr));
														}
													}
												}
												kx[k] = (colx + xboundr);
												if (frgm >= physicsMultiplier) {
													crank[c][k]++;
													if (crank[c][k] > 2) {
														sprks(cn, (kx[k] - xboundr), ky[k], kz[k], cornerVelX[c][k], cornerVelY[c][k], cornerVelZ[c][k], 2);
														if (c == 0) {
															scrapesnd(cornerVelX[c][k], cornerVelY[c][k], cornerVelZ[c][k]);
														}
													}
												}
												var bmac = (Math.abs(mcos(pxy[c])) + Math.abs(mcos(pzy[c])));
												bmac = (bmac / 4);
												if (bmac > 0.3) {
													bmac = 0.3;
												}
												if (wastouch) {
													bmac = 0;
												}
												bmac += (carDefinition.bounce[cn] - 0.2);
												if (bmac < 1.1) {
													bmac = 1.1;
												}
												regn(0, k, Math.abs((cornerVelX[c][k] * bmac * rad.dam)), c);
												if (cornerVelX[c][k] <= 0) {
													cornerVelX[c][k] += Math.abs((cornerVelX[c][k] * bmac));
												}
												skidState[c] = 2;
												spinlocate = true;
												uwall[c] = true;
												if ((obo[o].typ != 35) && (obo[o].typ != 36) && (obo[o].typ != 39 || cp.stage == 13) && (obo[o].typ != 1 || cp.stage != 16)) {
													wall[c] = o;
												}
											}
											if ((obo[o].bnd[3] != 1) && (normx < 0) && (kx[k] > (colx - xboundr)) && (kx[k] < (colx - xboundr + rad.wallDepthTolerance)) && (cornerVelX[c][k] >= -1.2 || bncbth)) {
												for (var j = 0; j < 4; j++) {
													if (k != j) {
														if (kx[j] <= (colx - xboundr)) {
															kx[j] -= (kx[k] - (colx - xboundr));
														}
													}
												}
												kx[k] = (colx - xboundr);
												if (frgm >= physicsMultiplier) {
													crank[c][k]++;
													if (crank[c][k] > 2) {
														sprks(cn, (kx[k] + xboundr), ky[k], kz[k], cornerVelX[c][k], cornerVelY[c][k], cornerVelZ[c][k], 2);
														if (c == 0) {
															scrapesnd(cornerVelX[c][k], cornerVelY[c][k], cornerVelZ[c][k]);
														}
													}
												}
												var bmac = (Math.abs(mcos(pxy[c])) + Math.abs(mcos(pzy[c])));
												bmac = (bmac / 4);
												if (bmac > 0.3) {
													bmac = 0.3;
												}
												if (wastouch) {
													bmac = 0;
												}
												bmac += (carDefinition.bounce[cn] - 0.2);
												if (bmac < 1.1) {
													bmac = 1.1;
												}
												regn(0, k, -Math.abs((cornerVelX[c][k] * bmac * rad.dam)), c);
												if (cornerVelX[c][k] >= 0) {
													cornerVelX[c][k] -= Math.abs((cornerVelX[c][k] * bmac));
												}
												skidState[c] = 2;
												spinlocate = true;
												uwall[c] = true;
												if ((obo[o].typ != 35) && (obo[o].typ != 36) && (obo[o].typ != 39 || cp.stage == 13) && (obo[o].typ != 1 || cp.stage != 16)) {
													wall[c] = o;
												}
											}
										}
									}
								}
								if (obo[o].typ == 26) {
									normy = Math.abs(normy);
								}
								if ((normy > 0.4) && (!cancelpln)) {
									var areaOrig = Math.abs(((vertx[1] - vertx[0]) * (vertz[2] - vertz[0])) - ((vertx[2] - vertx[0]) * (vertz[1] - vertz[0])));
									var area1 = Math.abs(((vertx[0] - crx) * (vertz[1] - crz)) - ((vertx[1] - crx) * (vertz[0] - crz)));
									var area2 = Math.abs(((vertx[1] - crx) * (vertz[2] - crz)) - ((vertx[2] - crx) * (vertz[1] - crz)));
									var area3 = Math.abs(((vertx[2] - crx) * (vertz[0] - crz)) - ((vertx[0] - crx) * (vertz[2] - crz)));
									if ((area1 + area2 + area3) <= (areaOrig + 10)) {
										var fct = 0;
										if ((vertz[0] - vertz[1]) != 0) {
											fct = ((kz[k] - (vertz[1] + rad.z)) / (vertz[0] - vertz[1]));
										} else {
											fct = 0;
										}
										var lx = (vertx[1] + ((vertx[0] - vertx[1]) * fct));
										var ly = (verty[1] + ((verty[0] - verty[1]) * fct));
										if ((vertz[0] - vertz[2]) != 0) {
											fct = ((kz[k] - (vertz[2] + rad.z)) / (vertz[0] - vertz[2]));
										} else {
											fct = 0;
										}
										var tx = (vertx[2] + ((vertx[0] - vertx[2]) * fct));
										var ty = (verty[2] + ((verty[0] - verty[2]) * fct));
										if ((tx - lx) != 0) {
											fct = ((kx[k] - (lx + rad.x)) / (tx - lx));
										} else {
											fct = 0;
										}
										var coly = ((ly + rad.y) + ((ty - ly) * fct));
										if (Math.abs(normy) == 1) {
											if ((ky[k] < (coly - gndEps)) && (ky[k] > (coly - 20))) {
												ntrt++;
												anyCornerGrounded[c] = true;
												onFlatGround[c] = true;
												if (!wastouch) {
													if (cornerVelY[c][k] != -0.7) {
														var mag = (cornerVelY[c][k] / 33.33);
														if (mag > 0.3) {
															mag = 0.3;
														}
														if (surfaceType == 0) {
															mag += 1.1;
														} else {
															mag += 1.2;
														}
														dustup(surfaceType, c, k, kx[k], ky[k], kz[k], cornerVelX[c][k], cornerVelZ[c][k], (mag * carDefinition.simag[cn]), 0, ((capsized[c]) && (carIsGrounded[c])));
													}
												}
												ky[k] = coly;
												if (capsized[c]) {
													if ((ontsprk) && (surfaceType == 0 || surfaceType == 1)) {
														sprkon[k] = 1;
													} else {
														sprkon[k] = 2;
													}
												}
												var bmac = (Math.abs(msin(pxy[c])) + Math.abs(msin(pzy[c])));
												bmac = (bmac / 3);
												if (bmac > 0.4) {
													bmac = 0.4;
												}
												bmac += carDefinition.bounce[cn];
												if (bmac < 1.1) {
													bmac = 1.1;
												}
												regn(2, k, Math.abs((cornerVelY[c][k] * bmac)), c);
												if (cornerVelY[c][k] < 0) {
													if (Math.abs(cornerVelY[c][k]) <= (gravity * physicsMultiplier * 1.5)) {
													cornerVelY[c][k] = 0;
												} else {
													cornerVelY[c][k] += Math.abs((cornerVelY[c][k] * bmac));
												}
												onorm[Math.floor(k * 0.5)] = 1;
												}
											}
										} else {
											if ((ty - ly) != 0) {
												fct = ((ky[k] - (ly + rad.y)) / (ty - ly));
											} else {
												fct = 0;
											}
											var colx = ((lx + rad.x) + ((tx - lx) * fct));
											fct = 0;
											if ((verty[0] - verty[1]) != 0) {
												fct = ((ky[k] - (verty[1] + rad.y)) / (verty[0] - verty[1]));
											} else {
												fct = 0;
											}
											lx = (vertx[1] + ((vertx[0] - vertx[1]) * fct));
											var lz = (vertz[1] + ((vertz[0] - vertz[1]) * fct));
											if ((verty[0] - verty[2]) != 0) {
												fct = ((ky[k] - (verty[2] + rad.y)) / (verty[0] - verty[2]));
											} else {
												fct = 0;
											}
											tx = (vertx[2] + ((vertx[0] - vertx[2]) * fct));
											var tz = (vertz[2] + ((vertz[0] - vertz[2]) * fct));
											if ((tx - lx) != 0) {
												fct = ((kx[k] - (lx + rad.x)) / (tx - lx));
											} else {
												fct = 0;
											}
											var colz = ((lz + rad.z) + ((tz - lz) * fct));
											if ((ky[k] < coly) && (ky[k] > (coly - 20))) {
												var bounceramp = false;
												if (Math.abs(normz) > Math.abs(normx)) {
													if (((normz > 0) && (cornerVelZ[c][k] < 0)) || ((normz < 0) && (cornerVelZ[c][k] > 0))) {
														bounceramp = true;
													}
												} else {
													if (((normx > 0) && (cornerVelX[c][k] < 0)) || ((normx < 0) && (cornerVelX[c][k] > 0))) {
														bounceramp = true;
													}
												}
												if (bounceramp) {
													var bmac = (Math.abs(msin(pxy[c])) + Math.abs(msin(pzy[c])));
													bmac = (bmac / 3);
													if (bmac > 0.4) {
														bmac = 0.4;
													}
													bmac += carDefinition.bounce[cn];
													if (bmac < 1.1) {
														bmac = 1.1;
													}
													if (cornerVelY[c][k] < 0) {
														cornerVelY[c][k] += Math.abs(cornerVelY[c][k] * bmac);
													}
													if (obo[o].typ == 39) {
														for (var ka = 0; ka < 4; ka++) {
															if (Math.abs(normz) > Math.abs(normx)) {
																if (normz > 0) {
																	cornerVelZ[c][ka] += Math.abs(cornerVelY[c][k] * bmac * 0.4);
																} else {
																	cornerVelZ[c][ka] -= Math.abs(cornerVelY[c][k] * bmac * 0.4);
																}
															} else {
																if (normx > 0) {
																	cornerVelX[c][ka] += Math.abs(cornerVelY[c][k] * bmac * 0.4);
																} else {
																	cornerVelX[c][ka] -= Math.abs(cornerVelY[c][k] * bmac * 0.4);
																}
															}
														}
													}
												}
												var trzy = (Math.acos(Math.abs(normy)) / 0.017453292519943295);
												var arct = (1 + ((50 - Math.abs(trzy)) / 30));
												if (arct < 1) {
													arct = 1;
												}
												var difco = ((coly - ky[k]) / (arct * 0.75)) * Math.pow(tpsScale, 0.3);
												cornerVelY[c][k] += difco;
												ky[k] = coly;
												if (difco > 0) {
													difco *= 20;
													difco = (100 - difco);
													if (difco < 2) {
														difco = 2;
													}
													if (Math.abs(normz) > Math.abs(normx)) {
														if (Math.abs((colz - kz[k])) < 100) {
															kz[k] += ((colz - kz[k]) / difco) * tpsScale;
														}
													} else {
														if (Math.abs((colx - kx[k])) < 100) {
															kx[k] += ((colx - kx[k]) / difco) * tpsScale;
														}
													}
												}
												if (surfaceType == 2) {
													ntroff++;
												} else {
													ntron++;
												}
												anyCornerGrounded[c] = true;
												onFlatGround[c] = false;
												if (capsized[c]) {
													if ((ontsprk) && (surfaceType == 0 || surfaceType == 1)) {
														sprkon[k] = 1;
													} else {
														sprkon[k] = 2;
													}
												}
												if (!wastouch) {
													if (surfaceType != 0) {
														var mag = 1.4;
														dustup(surfaceType, c, i, kx[i], ky[i], kz[i], cornerVelX[c][i], cornerVelZ[c][i], (mag * carDefinition.simag[cn]), 0, ((capsized[c]) && (carIsGrounded[c])));
													}
												}
												onorm[Math.floor(k * 0.5)] = normy;
											}
										}
									}
								}
							}
						}
					}
				}
			}
			if (ntroff == 4) {
				carIsGrounded[c] = true;
			}
			if (ntrt == 4) {
				ntr = 4;
			}
		}
		if (ntron == 4) {
			carIsGrounded[c] = true;
		}
		if (c == 0) {
			for (var i = 0; i < 2; i++) {
				if (lonorm[i] != onorm[i]) {
					if ((lonorm[i] > 0) && (onorm[i] > 0)) {
						if (Math.abs(lonorm[i] - onorm[i]) > 0.015) {
							bumpsnd(i, Math.sqrt((avnx * avnx) + (avnz * avnz)), surfaceType);
						}
					}
					lonorm[i] = onorm[i];
				}
			}
		}
		if (frgm >= physicsMultiplier) {
			var allsparks = 0;
			for (var k = 0; k < 4; k++) {
				if (sprkon[k] == 1) {
					allsparks++;
				}
			}
			if (allsparks != 4) {
				for (var k = 0; k < 4; k++) {
					if (sprkon[k] == 1) {
						sprks(cn, kx[k], ky[k], kz[k], cornerVelX[c][k], cornerVelY[c][k], cornerVelZ[c][k], 1);
					}
					if ((c == 0) && (sprkon[k])) {
						grndscrapesnd(sprkon[k], cornerVelX[c][k], cornerVelY[c][k], cornerVelZ[c][k]);
					}
				}
			} else {
				var k = Math.floor(Math.random() * 4);
				if (k == 4) {
					k = 0;
				}
				sprks(cn, ((kx[k] + car[c].x) / 2), ky[k], ((kz[k] + car[c].z) / 2), cornerVelX[c][k], cornerVelY[c][k], cornerVelZ[c][k], 1);
				k = Math.floor(Math.random() * 4);
				if (k == 4) {
					k = 0;
				}
				sprks(cn, ((kx[k] + car[c].x) / 2), ky[k], ((kz[k] + car[c].z) / 2), cornerVelX[c][k], cornerVelY[c][k], cornerVelZ[c][k], 1);
				if (c == 0) {
					grndscrapesnd(1, cornerVelX[c][k], cornerVelY[c][k], cornerVelZ[c][k]);
				}
			}
		}
		// --- RESTORED INVISIBLE SKY-HIGH WALL HITBOXES ---
		// These only exist if the stage explicitly requested them! 
		// Because they don't check for Y, they act as infinitely tall safety nets.
		for (var k = 0; k < 4; k++) {
			if (limb !== null && (kz[k] < (limb + zboundr)) && (kz[k] > (limb + zboundr - 20))) {
				for (var j = 0; j < 4; j++) {
					if (k != j) {
						if (kz[j] >= (limb + zboundr)) {
							kz[j] -= (kz[k] - (limb + zboundr));
						}
					}
				}
				kz[k] = (limb + zboundr);
				if ((frgm >= physicsMultiplier) && (ky[k] < 20)) {
					crank[c][k]++;
					if (crank[c][k] > 2) {
						sprks(cn, kx[k], ky[k], (kz[k] - zboundr), cornerVelX[c][k], cornerVelY[c][k], cornerVelZ[c][k], 2);
						if (c == 0) {
							scrapesnd(cornerVelX[c][k], cornerVelY[c][k], cornerVelZ[c][k]);
						}
					}
				}
				var bmac = (Math.abs(mcos(pxy[c])) + Math.abs(mcos(pzy[c])));
				bmac = (bmac / 4);
				if (bmac > 0.3) { bmac = 0.3; }
				if (wastouch) { bmac = 0; }
				bmac += (carDefinition.bounce[cn] - 0.2);
				if (bmac < 1.1) { bmac = 1.1; }
				regn(1, k, Math.abs((cornerVelZ[c][k] * bmac)), c);
				if (cornerVelZ[c][k] <= 0) { cornerVelZ[c][k] += Math.abs((cornerVelZ[c][k] * bmac)); }
				skidState[c] = 2; spinlocate = true; wall[c] = limbo;
			}
			
			if (limt !== null && (kz[k] > (limt - zboundr)) && (kz[k] < (limt - zboundr + 20))) {
				for (var j = 0; j < 4; j++) {
					if (k != j) {
						if (kz[j] <= (limt - zboundr)) {
							kz[j] -= (kz[k] - (limt - zboundr));
						}
					}
				}
				kz[k] = (limt - zboundr);
				if ((frgm >= physicsMultiplier) && (ky[k] < 20)) {
					crank[c][k]++;
					if (crank[c][k] > 2) {
						sprks(cn, kx[k], ky[k], (kz[k] + zboundr), cornerVelX[c][k], cornerVelY[c][k], cornerVelZ[c][k], 2);
						if (c == 0) {
							scrapesnd(cornerVelX[c][k], cornerVelY[c][k], cornerVelZ[c][k]);
						}
					}
				}
				var bmac = (Math.abs(mcos(pxy[c])) + Math.abs(mcos(pzy[c])));
				bmac = (bmac / 4);
				if (bmac > 0.3) { bmac = 0.3; }
				if (wastouch) { bmac = 0; }
				bmac += (carDefinition.bounce[cn] - 0.2);
				if (bmac < 1.1) { bmac = 1.1; }
				regn(1, k, -Math.abs((cornerVelZ[c][k] * bmac)), c);
				if (cornerVelZ[c][k] >= 0) { cornerVelZ[c][k] -= Math.abs((cornerVelZ[c][k] * bmac)); }
				skidState[c] = 2; spinlocate = true; wall[c] = limto;
			}
			
			if (limr !== null && (kx[k] < (limr + xboundr)) && (kx[k] > (limr + xboundr - 20))) {
				for (var j = 0; j < 4; j++) {
					if (k != j) {
						if (kx[j] >= (limr + xboundr)) {
							kx[j] -= (kx[k] - (limr + xboundr));
						}
					}
				}
				kx[k] = (limr + xboundr);
				if ((frgm >= physicsMultiplier) && (ky[k] < 20)) {
					crank[c][k]++;
					if (crank[c][k] > 2) {
						sprks(cn, (kx[k] - xboundr), ky[k], kz[k], cornerVelX[c][k], cornerVelY[c][k], cornerVelZ[c][k], 2);
						if (c == 0) {
							scrapesnd(cornerVelX[c][k], cornerVelY[c][k], cornerVelZ[c][k]);
						}
					}
				}
				var bmac = (Math.abs(mcos(pxy[c])) + Math.abs(mcos(pzy[c])));
				bmac = (bmac / 4);
				if (bmac > 0.3) { bmac = 0.3; }
				if (wastouch) { bmac = 0; }
				bmac += (carDefinition.bounce[cn] - 0.2);
				if (bmac < 1.1) { bmac = 1.1; }
				regn(0, k, Math.abs((cornerVelX[c][k] * bmac)), c);
				if (cornerVelX[c][k] <= 0) { cornerVelX[c][k] += Math.abs((cornerVelX[c][k] * bmac)); }
				skidState[c] = 2; spinlocate = true; wall[c] = limro;
			}
			
			if (liml !== null && (kx[k] > (liml - xboundr)) && (kx[k] < (liml - xboundr + 20))) {
				for (var j = 0; j < 4; j++) {
					if (k != j) {
						if (kx[j] <= (liml - xboundr)) {
							kx[j] -= (kx[k] - (liml - xboundr));
						}
					}
				}
				kx[k] = (liml - xboundr);
				if ((frgm >= physicsMultiplier) && (ky[k] < 20)) {
					crank[c][k]++;
					if (crank[c][k] > 2) {
						sprks(cn, (kx[k] + xboundr), ky[k], kz[k], cornerVelX[c][k], cornerVelY[c][k], cornerVelZ[c][k], 2);
						if (c == 0) {
							scrapesnd(cornerVelX[c][k], cornerVelY[c][k], cornerVelZ[c][k]);
						}
					}
				}
				var bmac = (Math.abs(mcos(pxy[c])) + Math.abs(mcos(pzy[c])));
				bmac = (bmac / 4);
				if (bmac > 0.3) { bmac = 0.3; }
				if (wastouch) { bmac = 0; }
				bmac += (carDefinition.bounce[cn] - 0.2);
				if (bmac < 1.1) { bmac = 1.1; }
				regn(0, k, -Math.abs((cornerVelX[c][k] * bmac)), c);
				if (cornerVelX[c][k] >= 0) { cornerVelX[c][k] -= Math.abs((cornerVelX[c][k] * bmac)); }
				skidState[c] = 2; spinlocate = true; wall[c] = limlo;
			}
		}
		// ----------------------------------------------------
		if (frgm >= physicsMultiplier) {
			for (var i = 0; i < 4; i++) {
				if (crank[c][i] == lcrank[c][i]) {
					crank[c][i][k] = 0;
				}
				lcrank[c][i] = crank[c][i];
			}
		}
		var nzy = 0, nzyr = 0, nxy = 0, nxyr = 0;

		// --- Hybrid Surface Physics Engine ---
		if (cornerVelY[c][0] != cornerVelY[c][1] || cornerVelY[c][0] != cornerVelY[c][2] || cornerVelY[c][0] != cornerVelY[c][3]) {
			
			// --- 1. PRE-CALCULATE TERRAIN NORMAL ---
			var v1x = kx[1] - kx[0], v1y = ky[1] - ky[0], v1z = kz[1] - kz[0];
			var v2x = kx[2] - kx[0], v2y = ky[2] - ky[0], v2z = kz[2] - kz[0];
			var tn1x = v1y * v2z - v1z * v2y;
			var tn1y = v1z * v2x - v1x * v2z;
			var tn1z = v1x * v2y - v1y * v2x;
			var tn1len = Math.sqrt(tn1x * tn1x + tn1y * tn1y + tn1z * tn1z);
			if (tn1len > 0) { tn1x /= tn1len; tn1y /= tn1len; tn1z /= tn1len; }

			var v3x = kx[3] - kx[1], v3y = ky[3] - ky[1], v3z = kz[3] - kz[1];
			var v4x = kx[2] - kx[1], v4y = ky[2] - ky[1], v4z = kz[2] - kz[1];
			var tn2x = v3y * v4z - v3z * v4y;
			var tn2y = v3z * v4x - v3x * v4z;
			var tn2z = v3x * v4y - v3y * v4x;
			var tn2len = Math.sqrt(tn2x * tn2x + tn2y * tn2y + tn2z * tn2z);
			if (tn2len > 0) { tn2x /= tn2len; tn2y /= tn2len; tn2z /= tn2len; }

			// Combined Terrain Normal
			var tnx = tn1x + tn2x;
			var tny = tn1y + tn2y;
			var tnz = tn1z + tn2z;
			var tnlen = Math.sqrt(tnx * tnx + tny * tny + tnz * tnz);
			if (tnlen > 0) { tnx /= tnlen; tny /= tnlen; tnz /= tnlen; }

			// [NEW] C# Full 3D Hemispheric Dot-Product Check
			var cosXz = mcos(car[c].xz);
			var sinXz = msin(car[c].xz);
			var curSinP = msin(pxy[c]);
			var curCosP = mcos(pxy[c]);
			var curSinZ = msin(pzy[c]);
			var curCosZ = mcos(pzy[c]);
			
			var carUpX = curSinP * cosXz + curCosP * curSinZ * sinXz;
			var carUpY = -curCosP * curCosZ;
			var carUpZ = curSinP * sinXz - curCosP * curSinZ * cosXz;

			// Ensures normal always points in the same hemisphere as the car's local roof
			var needsFlip = (tnx * carUpX + tny * carUpY + tnz * carUpZ) < 0;
			if (needsFlip) {
				tnx = -tnx; tny = -tny; tnz = -tnz;
			}

			// --- 2. DYNAMIC PHYSICS SWAP ---
			var NFMWheels = (Math.abs(tny) > 0.99);

			if (NFMWheels) {
				// [NEW] C# Twin-Angle (Gimbal Lock) Resolution
				var sinP = tnx * cosXz + tnz * sinXz;
				var cosP_sinZ = tnx * sinXz - tnz * cosXz;
				var cosP_cosZ = -tny;

				var absCosP = Math.sqrt(cosP_cosZ * cosP_cosZ + cosP_sinZ * cosP_sinZ);

				function unwrap(a, reference) {
					while (a - reference > 180) a -= 360;
					while (a - reference < -180) a += 360;
					return a;
				}

				// Protect against Atan2 noise when car is near +/- 90 degrees roll
				var gimbalLocked = absCosP < 0.15;

				// Calculate both mathematically valid angle twins
				var p1 = unwrap(Math.atan2(sinP, absCosP) * (180 / Math.PI), pxy[c]);
				var z1 = gimbalLocked ? pzy[c] : unwrap(Math.atan2(cosP_sinZ, cosP_cosZ) * (180 / Math.PI), pzy[c]);
				var p2 = unwrap(180 - p1, pxy[c]);
				var z2 = gimbalLocked ? pzy[c] : unwrap(z1 + 180, pzy[c]);

				// Discard the upside-down twin, keep whichever angle preserves our current heading!
				var useFirst = gimbalLocked
					? Math.abs(p1 - pxy[c]) <= Math.abs(p2 - pxy[c])
					: Math.abs(z1 - pzy[c]) <= Math.abs(z2 - pzy[c]);

				var targetPxy = useFirst ? p1 : p2;
				var targetPzy = useFirst ? z1 : z2;

				// [NEW] Tip-over logic: Prevents balancing indefinitely on nose/tail
				if (anyCornerGrounded[c] && Math.abs(mcos(pxy[c])) > 0.5) {
					var z = targetPzy;
					while (z > 180) z -= 360;
					while (z <= -180) z += 360;
					var lean = Math.abs(z) - 90;
					if (Math.abs(lean) < 15) {
						var away = lean > 0 ? 1 : -1;
						targetPzy += (z >= 0 ? away : -away) * 9 * physicsMultiplier;
					}
				}

				// Determine final rotational deltas
				var diffPzy = targetPzy - pzy[c];
				var diffPxy = targetPxy - pxy[c];

				// Cap the maximum rotation per frame to prevent violent snaps
				var maxSnap = 100.0 * physicsMultiplier; 
				if (diffPzy > maxSnap) diffPzy = maxSnap;
				if (diffPzy < -maxSnap) diffPzy = -maxSnap;
				if (diffPxy > maxSnap) diffPxy = maxSnap;
				if (diffPxy < -maxSnap) diffPxy = -maxSnap;

				// Interpolate smoothly (Fixes the 30Hz suspension oscillation!)
				var smoothRate = 0.65 * physicsMultiplier; 
				var smoothRate = 1.0;
				if (smoothRate > 1.0) smoothRate = 1.0;

				pzy[c] += diffPzy * smoothRate;
				pxy[c] += diffPxy * smoothRate;
			} else {
				// --- ORIGINAL 2004 PHYSICS (Ramps) ---
				var mlt = 0;
				var arch = 0;
				
				if (cornerVelY[c][2] != cornerVelY[c][0]) {
					if (cornerVelY[c][2] < cornerVelY[c][0]) { mlt = -1; } else { mlt = 1; }
					arch = (Math.sqrt(((kz[0] - kz[2]) * (kz[0] - kz[2]) + (ky[0] - ky[2]) * (ky[0] - ky[2]) + (kx[0] - kx[2]) * (kx[0] - kx[2]))) / (Math.abs(car[c].keyz[0]) + Math.abs(car[c].keyz[2])));
					if (arch >= 0.9998) { nzy = mlt; } else { nzy = ((Math.acos(arch) / 0.017453292519943295) * mlt); }
				}
				if (cornerVelY[c][3] != cornerVelY[c][1]) {
					if (cornerVelY[c][3] < cornerVelY[c][1]) { mlt = -1; } else { mlt = 1; }
					arch = (Math.sqrt(((kz[1] - kz[3]) * (kz[1] - kz[3]) + (ky[1] - ky[3]) * (ky[1] - ky[3]) + (kx[1] - kx[3]) * (kx[1] - kx[3]))) / (Math.abs(car[c].keyz[1]) + Math.abs(car[c].keyz[3])));
					if (arch >= 0.9998) { nzyr = mlt; } else { nzyr = ((Math.acos(arch) / 0.017453292519943295) * mlt); }
				}
				if (cornerVelY[c][1] != cornerVelY[c][0]) {
					if (cornerVelY[c][1] < cornerVelY[c][0]) { mlt = -1; } else { mlt = 1; }
					arch = (Math.sqrt(((kz[0] - kz[1]) * (kz[0] - kz[1]) + (ky[0] - ky[1]) * (ky[0] - ky[1]) + (kx[0] - kx[1]) * (kx[0] - kx[1]))) / (Math.abs(car[c].keyx[0]) + Math.abs(car[c].keyx[1])));
					if (arch >= 0.9998) { nxy = mlt; } else { nxy = ((Math.acos(arch) / 0.017453292519943295) * mlt); }
				}
				if (cornerVelY[c][3] != cornerVelY[c][2]) {
					if (cornerVelY[c][3] < cornerVelY[c][2]) { mlt = -1; } else { mlt = 1; }
					arch = (Math.sqrt(((kz[2] - kz[3]) * (kz[2] - kz[3]) + (ky[2] - ky[3]) * (ky[2] - ky[3]) + (kx[2] - kx[3]) * (kx[2] - kx[3]))) / (Math.abs(car[c].keyx[2]) + Math.abs(car[c].keyx[3])));
					if (arch >= 0.9998) { nxyr = mlt; } else { nxyr = ((Math.acos(arch) / 0.017453292519943295) * mlt); }
				}
			}
		}
		// ---------------------------------------
		if (spinlocate) {
			var dxz = Math.abs(car[c].xz + 45);
			while (dxz > 180) {
				dxz -= 360;
			}
			if (Math.abs(dxz) > 90) {
				yawSpinSignA[c] = 1;
			} else {
				yawSpinSignA[c] = -1;
			}
			dxz = Math.abs(car[c].xz - 45);
			while (dxz > 180) {
				dxz -= 360;
			}
			if (Math.abs(dxz) > 90) {
				yawSpinSignB[c] = 1;
			} else {
				yawSpinSignB[c] = -1;
			}
		}
		car[c].xz += (spinTorqueFactor[c] * 10 * physicsMultiplier * ((cornerVelZ[c][0] * yawSpinSignB[c]) - (cornerVelZ[c][1] * yawSpinSignA[c]) + (cornerVelZ[c][2] * yawSpinSignA[c]) - (cornerVelZ[c][3] * yawSpinSignB[c]) + (cornerVelX[c][0] * yawSpinSignA[c]) + (cornerVelX[c][1] * yawSpinSignB[c]) - (cornerVelX[c][2] * yawSpinSignB[c]) - (cornerVelX[c][3] * yawSpinSignA[c])));
		if (Math.abs(nzyr) > Math.abs(nzy)) {
			nzy = nzyr;
		}
		if (Math.abs(nxyr) > Math.abs(nxy)) {
			nxy = nxyr;
		}
		if (!zyinv) {
			pzy[c] += (nzy * physicsMultiplier);
		} else {
			pzy[c] -= (nzy * physicsMultiplier);
		}
		if (!xyinv) {
			pxy[c] += (nxy * physicsMultiplier);
		} else {
			pxy[c] -= (nxy * physicsMultiplier);
		}
		if (ntr == 4) {
			var tat = 0;
			while (pzy[c] < 360) {
				pzy[c] += 360;
				car[c].zy += 360;
			}
			while (pzy[c] > 360) {
				pzy[c] -= 360;
				car[c].zy -= 360;
			}
			if ((pzy[c] < 190) && (pzy[c] > 170)) {
				pzy[c] = 180;
				car[c].zy = 180;
				tat++;
			}
			if ((pzy[c] > 350) || (pzy[c] < 10)) {
				pzy[c] = 0;
				car[c].zy = 0;
				tat++;
			}
			while (pxy[c] < 360) {
				pxy[c] += 360;
				car[c].xy += 360;
			}
			while (pxy[c] > 360) {
				pxy[c] -= 360;
				car[c].xy -= 360;
			}
			if ((pxy[c] < 190) && (pxy[c] > 170)) {
				pxy[c] = 180;
				car[c].xy = 180;
				tat++;
			}
			if ((pxy[c] > 350) || (pxy[c] < 10)) {
				pxy[c] = 0;
				car[c].xy = 0;
				tat++;
			}
			if (tat == 2) {
				carIsGrounded[c] = true;
			}
		}
		if (frgm >= physicsMultiplier) {
			if ((!carIsGrounded[c]) && (anyCornerGrounded[c])) {
				if (cntouch[c] == 10) {
					carIsGrounded[c] = true;
				} else {
					cntouch[c]++;
				}
			} else {
				cntouch[c] = 0;
			}
		}
		var oldCarX = car[c].x;
		var oldCarY = car[c].y;
		var oldCarZ = car[c].z;

		car[c].y = (((ky[0] + ky[1] + ky[2] + ky[3]) / 4) - (keyy * mcos(pzy[c]) * mcos(pxy[c])) + (ytrim * physicsMultiplier));
		if (zyinv) {
			mlt = -1;
		} else {
			mlt = 1;
		}
		var kxOff = ((-(car[c].keyx[0] * mcos(car[c].xz)) + (mlt * car[c].keyz[0] * msin(car[c].xz)) - (car[c].keyx[1] * mcos(car[c].xz)) + (mlt * car[c].keyz[1] * msin(car[c].xz)) - (car[c].keyx[2] * mcos(car[c].xz)) + (mlt * car[c].keyz[2] * msin(car[c].xz)) - (car[c].keyx[3] * mcos(car[c].xz)) + (mlt * car[c].keyz[3] * msin(car[c].xz))) / 4);
		var kzOff = ((-(mlt * car[c].keyz[0] * mcos(car[c].xz)) - (car[c].keyx[0] * msin(car[c].xz)) - (mlt * car[c].keyz[1] * mcos(car[c].xz)) - (car[c].keyx[1] * msin(car[c].xz)) - (mlt * car[c].keyz[2] * mcos(car[c].xz)) - (car[c].keyx[2] * msin(car[c].xz)) - (mlt * car[c].keyz[3] * mcos(car[c].xz)) - (car[c].keyx[3] * msin(car[c].xz))) / 4);

		var quirkY = (rkyAvg - (keyy * mcos(pzy[c]) * mcos(pxy[c]))) - oldCarY;
		var quirkX = (rkxAvg + kxOff + (keyy * msin(pxy[c]) * mcos(car[c].xz)) - (keyy * msin(pzy[c]) * msin(car[c].xz))) - oldCarX;
		var quirkZ = (rkzAvg + kzOff + (keyy * msin(pxy[c]) * msin(car[c].xz)) - (keyy * msin(pzy[c]) * mcos(car[c].xz))) - oldCarZ;

		car[c].x = (((kx[0] + kx[1] + kx[2] + kx[3]) / 4) + kxOff + (keyy * msin(pxy[c]) * mcos(car[c].xz)) - (keyy * msin(pzy[c]) * msin(car[c].xz)) + (xtrim * physicsMultiplier));
		car[c].z = (((kz[0] + kz[1] + kz[2] + kz[3]) / 4) + kzOff + (keyy * msin(pxy[c]) * msin(car[c].xz)) - (keyy * msin(pzy[c]) * mcos(car[c].xz)) + (ztrim * physicsMultiplier));

		// Matches Java NFM (20 TPS) hyperglide strength at any TPS, including the zyinv North/South swap.
		// Set window.enableHypergliding = false to disable hypergliding completely.
		var hgScale = (window.enableHypergliding === false) ? 0.0 : physicsMultiplier;
		car[c].x -= (1.0 - hgScale) * quirkX;
		car[c].y -= (1.0 - hgScale) * quirkY;
		car[c].z -= (1.0 - hgScale) * quirkZ;
		if ((Math.abs(speed[c]) > 10) || (!carIsGrounded[c])) {
			if (Math.abs(pxy[c] - car[c].xy) >= (4 * physicsMultiplier)) {
				if (pxy[c] > car[c].xy) {
					car[c].xy += ((2 * physicsMultiplier) + ((pxy[c] - car[c].xy) / 2));
				} else {
					car[c].xy -= ((2 * physicsMultiplier) + ((car[c].xy - pxy[c]) / 2));
				}
			} else {
				car[c].xy = pxy[c];
			}
			if (Math.abs(pzy[c] - car[c].zy) >= (4 * physicsMultiplier)) {
				if (pzy[c] > car[c].zy) {
					car[c].zy += ((2 * physicsMultiplier) + ((pzy[c] - car[c].zy) / 2));
				} else {
					car[c].zy -= ((2 * physicsMultiplier) + ((car[c].zy - pzy[c]) / 2));
				}
			} else {
				car[c].zy = pzy[c];
			}
		}
		if ((anyCornerGrounded[c]) && (!capsized[c])) {
			var mtilt = ((speed[c] / carDefinition.swits[cn][2]) * 14 * (carDefinition.bounce[cn] - 0.4));
			if ((u[c].left) && (tilt[c] < mtilt) && (tilt[c] >= 0)) {
				tilt[c] += (0.4 * physicsMultiplier);
			} else {
				if ((u[c].right) && (tilt[c] > -mtilt) && (tilt[c] <= 0)) {
					tilt[c] -= (0.4 * physicsMultiplier);
				} else {
					if (Math.abs(tilt[c]) > (3 * (carDefinition.bounce[cn] - 0.4) * tpsScale)) {
	if (tilt[c] > 0) {
		tilt[c] -= (3 * (carDefinition.bounce[cn] - 0.3) * tpsScale);
	} else {
		tilt[c] += (3 * (carDefinition.bounce[cn] - 0.3) * tpsScale);
	}
} else {
	tilt[c] = 0;
}
				}
			}
			car[c].xy += tilt[c];
			if (onFlatGround[c]) {
				car[c].y -= ((Math.abs(tilt[c]) / 30) * physicsMultiplier);
			}
		} else {
			if (tilt[c] != 0) {
				tilt[c] = 0;
			}
		}
		if (frgm >= physicsMultiplier) {
			if ((carIsGrounded[c]) && (surfaceType == 2)) {
				car[c].zy += (((Math.random() * 5 * speed[c] / carDefinition.swits[cn][2]) - (2.5 * speed[c] / carDefinition.swits[cn][2])) * (carDefinition.bounce[cn] - 0.3));
				car[c].xy += (((Math.random() * 5 * speed[c] / carDefinition.swits[cn][2]) - (2.5 * speed[c] / carDefinition.swits[cn][2])) * (carDefinition.bounce[cn] - 0.3));
			}
			if ((anyCornerGrounded[c]) && (surfaceType == 1)) {
				car[c].zy += (((Math.random() * 3.34 * speed[c] / carDefinition.swits[cn][2]) - (1.67 * speed[c] / carDefinition.swits[cn][2])) * (carDefinition.bounce[cn] - 0.3));
				car[c].xy += (((Math.random() * 3.34 * speed[c] / carDefinition.swits[cn][2]) - (1.67 * speed[c] / carDefinition.swits[cn][2])) * (carDefinition.bounce[cn] - 0.3));
			}
		}
		if (frgm >= physicsMultiplier) {
			if (hitmag[c] >= carDefinition.maxmag[cn]) {
				if (repcar[c].destat == 700) {
					repcar[c].destat = 430;
					if (lastcolido[c] != 0) {
						repcar[c].destedbyzero = lastcolido[c];
					}
				}
				if (cntdest[c] < 6) {
					if (embos[c] == 0) {
						car[c].fxAlpha = 0;
						embodir[c] = Math.floor(Math.random() * 3);
						if (embodir[c] == 3) {
							embodir[c] = 0;
						}
						embomag[c] = (1.2 + (Math.random() * 0.2));
					}
					if (embos[c] == 1) {
						car[c].fxAlpha = 2;
					}
					embos[c]++;
					if (embos[c] == 2) {
						embos[c] = 0;
						cntdest[c]++;
					}
				} else {
					if (cntdest[c] == 6) {
						car[c].fxAlpha = 0;
						embodir[c] = 0;
						chipburn(c);
						embos[c] = 0;
						cntdest[c] = 7;
					}
					firexp(c, avnx, ((cornerVelY[c][0] + cornerVelY[c][1] + cornerVelY[c][2] + cornerVelY[c][3]) / 4), avnz);
					if (cntdest[c] < 24) {
						embos[c]++;
						if (embos[c] == 5) {
							burn(c);
							embos[c] = 0;
							cntdest[c]++;
						}
					}
				}
				if (cntdest[c] == 4) {
					dest[c] = true;
				}
			}
		}
		var pnt = 0,
		pyclos = 0;
		var ic = 0;
		if (nofocus[c]) {
			cov = 1;
		} else {
			cov = 7;
		}
		for (var i = 0; i < cp.n; i++) {
			if (cp.typ[i] > 0) {
				ic++;
				if (cp.typ[i] == 1) {
					if (clear[c] == (ic + (nlaps[c] * cp.nsp))) {
						cov = 1;
					}
					if ((Math.abs(car[c].z - cp.z[i]) < (6 + (Math.abs(cornerVelZ[c][0] + cornerVelZ[c][1] + cornerVelZ[c][2] + cornerVelZ[c][3]) / 4))) && (Math.abs(car[c].x - cp.x[i]) < 70) && (Math.abs(car[c].y - cp.y[i] - 15) < 45)) {
						if (clear[c] == (ic + (nlaps[c] * cp.nsp) - 1)) {
							clear[c] = (ic + (nlaps[c] * cp.nsp));
							pcleared[c] = i;
							focus[c] = -1;
						}
					}
				}
				if (cp.typ[i] == 2) {
					if (clear[c] == (ic + (nlaps[c] * cp.nsp))) {
						cov = 1;
					}
					if ((Math.abs(car[c].x - cp.x[i]) < (6 + (Math.abs(cornerVelX[c][0] + cornerVelX[c][1] + cornerVelX[c][2] + cornerVelX[c][3]) / 4))) && (Math.abs(car[c].z - cp.z[i]) < 70) && (Math.abs(car[c].y - cp.y[i] - 15) < 45)) {
						if (clear[c] == (ic + (nlaps[c] * cp.nsp) - 1)) {
							clear[c] = (ic + (nlaps[c] * cp.nsp));
							pcleared[c] = i;
							focus[c] = -1;
						}
					}
				}
			}
			if (((pyo((car[c].x / 10), (cp.x[i] / 10), (car[c].z / 10), (cp.z[i] / 10)) * cov) < pyclos) || (pyclos == 0)) {
				pnt = i;
				pyclos = (pyo((car[c].x / 10), (cp.x[i] / 10), (car[c].z / 10), (cp.z[i] / 10)) * cov);
			}
		}
		if (clear[c] == (ic + (nlaps[c] * cp.nsp))) {
			nlaps[c]++;
		}
		if (c == im) {
			oncheckpoint = clear[c];
			while (oncheckpoint >= cp.nsp) {
				oncheckpoint -= cp.nsp;
			}
			if (clear[c] == ((cp.nlaps * cp.nsp) - 1)) {
				onlastcheck = true;
			}
			if (cp.haltall) {
				onlastcheck = false;
			}
		}
		if (focus[c] == -1) {
			if (c == 0) {
				pnt += 2;
			} else {
				pnt++;
			}
			if (!nofocus[c]) {
				if ((cp.stage == 5) && (pcleared[c] == 27 || pcleared[c] == 35) && (pnt < 29)) {
					pnt = 33;
				}
				ic = (pcleared[c] + 1);
				if (ic >= cp.n) {
					ic = 0;
				}
				while (cp.typ[ic] <= 0) {
					ic++;
					if (ic >= cp.n) {
						ic = 0;
					}
				}
				if (pnt > ic) {
					if ((clear[c] != (nlaps[c] * cp.nsp)) || (pnt < pcleared[c])) {
						if ((cp.stage != 9) || (ic != 9) || (pnt < 16)) {
							pnt = ic;
							focus[c] = pnt;
						} else {
							pnt = 0;
						}
					}
				}
			}
			if (pnt >= cp.n) {
				pnt -= cp.n;
			}
			if (cp.typ[pnt] == -3) {
				pnt = 0;
			}
			if (c == 0) {
				if (missedcp[c] != -1) {
					missedcp[c] = -1;
				}
			} else {
				if (missedcp[c] != 0) {
					missedcp[c] = 0;
				}
			}
		} else {
			pnt = focus[c];
			if (c == 0) {
				if ((missedcp[c] == 0) && (carIsGrounded[c]) && (Math.sqrt(pyo((car[c].x / 10), (cp.x[focus[c]] / 10), (car[c].z / 10), (cp.z[focus[c]] / 10))) > 80)) {
					missedcp[c] = 1;
				}
				if ((missedcp[c] == -2) && (Math.sqrt(pyo((car[c].x / 10), (cp.x[focus[c]] / 10), (car[c].z / 10), (cp.z[focus[c]] / 10))) < 40)) {
					missedcp[c] = 0;
				}
				if ((missedcp[c] != 0) && (carIsGrounded[c]) && Math.sqrt(pyo((car[c].x / 10), (cp.x[focus[c]] / 10), (car[c].z / 10), (cp.z[focus[c]] / 10))) < 25) {
					missedcp[c] = 68;
				}
			} else {
				missedcp[c] = 1;
			}
			if (nofocus[c]) {
				focus[c] = -1;
				missedcp[c] = 0;
			}
		}
		if (nofocus[c]) {
			nofocus[c] = false;
		}
		point[c] = pnt;
		if (!car[c].fcnt) {
			for (var i = 0; i < nf; i++) {
				if (Math.abs(obo[fi[i]].mat[10]) > Math.abs(obo[fi[i]].mat[8])) {
					if ((Math.abs(car[c].z - obo[fi[i]].z) < 20) && (py(car[c].x, obo[fi[i]].x, car[c].y, obo[fi[i]].y) < 55)) {
						car[c].fcnt = 20;
						var fui = -1;
 	for (var fxi = 0; fxi < repcar[c].nfix; fxi++) {
 		if (repcar[c].fixat[fxi] < 0) { fui = fxi; break; }
 	}
 	if (fui == -1) { fui = repcar[c].nfix; repcar[c].nfix++; }
 	repcar[c].fixat[fui] = 430;
						if (c == 0) {
							playsnd("carfixed", 1);
						}
					}
				} else {
					if ((Math.abs(car[c].x - obo[fi[i]].x) < 20) && (py(car[c].z, obo[fi[i]].z, car[c].y, obo[fi[i]].y) < 55)) {
						car[c].fcnt = 20;
						var fui = -1;
 	for (var fxi = 0; fxi < repcar[c].nfix; fxi++) {
 		if (repcar[c].fixat[fxi] < 0) { fui = fxi; break; }
 	}
 	if (fui == -1) { fui = repcar[c].nfix; repcar[c].nfix++; }
 	repcar[c].fixat[fui] = 430;
						if (c == 0) {
							playsnd("carfixed", 1);
						}
					}
				}
			}
		} else {
			onelec = true;
			car[c].fxAlpha = 0;
			if (car[c].fcnt % 2 == 0) {
				if (Math.random() > 0.333) {
					if (Math.random() > Math.random()) {
						car[c].fxAlpha = 3;
					} else {
						car[c].fxAlpha = 2;
					}
				}
			}
			if (frgm >= physicsMultiplier) {
				if (car[c].fcnt == 20) {
					squash[c] = 0;
					nbsq[c] = 0;
					hitmag[c] = 0;
					cntdest[c] = 0;
					dest[c] = false;
					if (c == 0) {
						cntwis = 0;
					}
				}
				if (car[c].fcnt == 5) {
					fixcar(c);
				}
				car[c].fcnt--;
				if (car[c].fcnt == 0) car[c].fxAlpha = 0;
			}
		}
		if (!carIsGrounded[c]) {
			if (trcnt[c] != 1) {
				trcnt[c] = 1;
				lxz[c] = car[c].xz;
			}
			if (loop[c] == 2 || loop[c] == -1) {
				travxy[c] += ((rcomp[c] - lcomp[c]) * physicsMultiplier);
				if (Math.abs(travxy[c]) > 135) {
					rtab[c] = true;
				}
				travzy[c] += ((ucomp[c] - dcomp[c]) * physicsMultiplier);
				if (travzy[c] > 135) {
					ftab[c] = true;
				}
				if (travzy[c] < -135) {
					btab[c] = true;
				}
			}
			if (lxz[c] != car[c].xz) {
				travxz[c] += (lxz[c] - car[c].xz);
				lxz[c] = car[c].xz;
			}
			if (frgm >= physicsMultiplier) {
				if (srfcnt[c] < 10) {
					if (uwall[c]) {
						surfer[c] = true;
					}
					srfcnt[c]++;
				}
			}
		} else {
			if (!dest[c]) {
				if (!capsized[c]) {
					if (capcnt[c] != 0) {
						capcnt[c] = 0;
					}
					if ((onFlatGround[c]) && (frgm >= physicsMultiplier)) {
						if (trcnt[c] != 0) {
							if (trcnt[c] == 9) {
								powerup[c] = 0;
								if (Math.abs(travxy[c]) > 90) {
									powerup[c] += (Math.abs(travxy[c]) / 24);
								} else {
									if (rtab[c]) {
										powerup[c] += 30;
									}
								}
								if (Math.abs(travzy[c]) > 90) {
									powerup[c] += (Math.abs(travzy[c]) / 18);
								} else {
									if (ftab[c]) {
										powerup[c] += 40;
									}
									if (btab[c]) {
										powerup[c] += 40;
									}
								}
								if (Math.abs(travxz[c]) > 90) {
									powerup[c] += (Math.abs(travxz[c]) / 18);
								}
								if (surfer[c]) {
									powerup[c] += 30;
								}
								power[c] += powerup[c];
								if ((c == im) && (powerup[c] > hpowerup) && (htyp <= 1) && (powerup[c] > 60 || cp.stage == 1 || cp.stage == 2)) {
									rpdcatch = 43;
									hpowerup = powerup[c];
								}
								if (power[c] > 200) {
									power[c] = 200; //this is the max power limit
									if (powerup[c] > 50) {
										xtpower[c] = 300;
									} else {
										xtpower[c] = 300;
									}
								}
								
								if (power[0] > maxPower) {
									power[0] = maxPower; //this is the max power limit
									if (powerup[0] > 150) {
										xtpower[0] = powerPinnedHigh;
									} else {
										xtpower[0] = powerPinnedLow;
									}
								}
							}
							if (trcnt[c] == 10) {
								travxy[c] = 0;
								travzy[c] = 0;
								travxz[c] = 0;
								ftab[c] = false;
								rtab[c] = false;
								btab[c] = false;
								trcnt[c] = 0;
								srfcnt[c] = 0;
								surfer[c] = false;
							} else {
								trcnt[c]++;
							}
						}
					}
				} else {
					if (trcnt[c] != 0) {
						travxy[c] = 0;
						travzy[c] = 0;
						travxz[c] = 0;
						ftab[c] = false;
						rtab[c] = false;
						btab[c] = false;
						trcnt[c] = 0;
						srfcnt[c] = 0;
						surfer[c] = false;
					}
					var flmat = 7,
					capto = 30;
					if (c == 0) {
						if ((cp.stage == 1) && (unlocked == 1)) {
							flmat = 30;
							capto = 10;
						}
						if ((cp.stage == 2) && (unlocked == 2)) {
							flmat = 30;
							capto = 10;
						}
						if ((cp.stage == 3) && (unlocked == 3)) {
							flmat = 25;
							capto = 15;
						}
						if ((cp.stage == 4) && (unlocked == 4)) {
							flmat = 20;
							capto = 20;
						}
						if ((cp.stage == 5) && (unlocked == 5)) {
							flmat = 14;
							capto = 25;
						}
					}
					if (capcnt[c] == 0) {
						var out = 0;
						for (var i = 0; i < 4; i++) {
							if ((Math.abs(cornerVelZ[c][i]) < flmat) && (Math.abs(cornerVelX[c][i]) < flmat)) {
								out++;
							}
						}
						if (out == 4) {
							capcnt[c] = 1;
						}
					} else {
						if (frgm >= physicsMultiplier) {
							capcnt[c]++;
							if (capcnt[c] == capto) {
								speed[c] = 0;
								car[c].y += carDefinition.flipy[cn];
								pxy[c] += 180;
								car[c].xy += 180;
								capcnt[c] = 0;
							}
						}
					}
				}
				if ((trcnt[c] == 0) && (speed[c] != 0)) {
					if (reLitPowerLoss) {
						var powerLossMultiplier = 1;
						if (c == 0) {
							if ((cp.stage == 1) && (unlocked == 1)) {
								powerLossMultiplier = 0.6;
							}
							if ((cp.stage == 2) && (unlocked == 2)) {
								powerLossMultiplier = 0.7;
							}
							if ((cp.stage == 3) && (unlocked == 3)) {
								powerLossMultiplier = 0.8;
							}
							if ((cp.stage == 4) && (unlocked == 4)) {
								powerLossMultiplier = 0.9;
							}
						}
					} else {
						powerLossMultiplier = 0.6; //disables the leaky tank (nfm1/2 behaviour, fixed by hand!)
					}
					if (xtpower[c] <= 0) {
						xtpower[c] = 0;
						if (power[c] > 0) {
							power[c] -= ((power[c] * power[c] * power[c] / carDefinition.powerloss[cn]) * powerLossMultiplier * tpsScale);
						} else {
							power[c] = 0;
						}
					} else {
						xtpower[c] -= tpsScale;
						if (xtpower[c] < 0) xtpower[c] = 0;
					}
				}
			}
		}
		if (uwall[c]) {
			uwall[c] = false;
		}
		if ((frgm >= physicsMultiplier) && (c != 0) && (lastcolido[c] != 0) && (!dest[c])) {
			lastcolido[c]--;
		}
		if (dest[c]) {
			if (cp.dested[c] == 0) {
				if (lastcolido[c] == 0) {
					cp.dested[c] = 1;
				} else {
					cp.dested[c] = 2;
				}
			}
		} else {
			if ((cp.dested[c] != 0) && (cp.dested[c] != 3)) {
				cp.dested[c] = 0;
			}
		}
		if ((c == im) && (rpdcatch != 0) && (htyp <= 1)) {
			rpdcatch--;
			if (rpdcatch == 0) {
				catchnow(1);
				if (htyp == 1) {
					hat = (265 + (Math.random() * 30));
				}
			}
		}
		var xmt = [1, 0, 0];
		var ymt = [0, 1, 0];
		var zmt = [0, 0, 1];
		rotomat(xmt, ymt, car[c].xy);
		rotomat(ymt, zmt, car[c].zy);
		rotomat(xmt, zmt, car[c].xz);
		car[c].mat[0] = xmt[0];
		car[c].mat[1] = ymt[0];
		car[c].mat[2] = zmt[0];
		car[c].mat[4] = xmt[1];
		car[c].mat[5] = ymt[1];
		car[c].mat[6] = zmt[1];
		car[c].mat[8] = xmt[2];
		car[c].mat[9] = ymt[2];
		car[c].mat[10] = zmt[2];
		if (embodir[c]) {
			car[c].mat[(embodir[c] * 4)] *= embomag[c];
			car[c].mat[((embodir[c] * 4) + 1)] *= embomag[c];
			car[c].mat[((embodir[c] * 4) + 2)] *= embomag[c];
		}
	}
}
function colide(c, xc) {
	var kx = [],
	ky = [],
	kz = [];
	var xkx = [],
	xky = [],
	xkz = [];
	for (var i = 0; i < 4; i++) {
		kx[i] = (car[c].x + car[c].keyx[i]);
		if (capsized[c]) {
			ky[i] = (car[c].y + carDefinition.flipy[car[c].typ] + squash[c]);
		} else {
			ky[i] = (car[c].y + car[c].grat);
		}
		kz[i] = (car[c].z + car[c].keyz[i]);
		xkx[i] = (car[xc].x + car[xc].keyx[i]);
		if (capsized[xc]) {
			xky[i] = (car[xc].y + carDefinition.flipy[car[xc].typ] + squash[xc]);
		} else {
			xky[i] = (car[xc].y + car[xc].grat);
		}
		xkz[i] = (car[xc].z + car[xc].keyz[i]);
	}
	rotate(kx, ky, car[c].x, car[c].y, car[c].xy, 4);
	rotate(ky, kz, car[c].y, car[c].z, car[c].zy, 4);
	rotate(kx, kz, car[c].x, car[c].z, car[c].xz, 4);
	rotate(xkx, xky, car[xc].x, car[xc].y, car[xc].xy, 4);
	rotate(xky, xkz, car[xc].y, car[xc].z, car[xc].zy, 4);
	rotate(xkx, xkz, car[xc].x, car[xc].z, car[xc].xz, 4);
	if (rpy(car[c].x, car[xc].x, car[c].y, car[xc].y, car[c].z, car[xc].z) < (((carobj[car[c].typ].colrad * carobj[car[c].typ].colrad) + (carobj[car[xc].typ].colrad * carobj[car[xc].typ].colrad)) * 1.5)) {
		if ((!caught[c][xc]) && (speed[c] != 0 || speed[xc] != 0)) {
			if (Math.abs(power[c] * speed[c] * carDefinition.moment[car[c].typ]) != Math.abs(power[xc] * speed[xc] * carDefinition.moment[car[xc].typ])) {
				if (Math.abs(power[c] * speed[c] * carDefinition.moment[car[c].typ]) > Math.abs(power[xc] * speed[xc] * carDefinition.moment[car[xc].typ])) {
					dominate[c][xc] = true;
				} else {
					dominate[c][xc] = false;
				}
			} else {
				if (carDefinition.moment[car[c].typ] > carDefinition.moment[car[xc].typ]) {
					dominate[c][xc] = true;
				} else {
					dominate[c][xc] = false;
				}
			}
			caught[c][xc] = true;
		}
	} else {
		if (caught[c][xc]) {
			caught[c][xc] = false;
			dominate[c][xc] = false;
		}
	}
	if (dominate[c][xc]) {
		var crad = ((((cornerVelZ[c][0] - cornerVelZ[xc][0] + cornerVelZ[c][1] - cornerVelZ[xc][1] + cornerVelZ[c][2] - cornerVelZ[xc][2] + cornerVelZ[c][3] - cornerVelZ[xc][3]) * (cornerVelZ[c][0] - cornerVelZ[xc][0] + cornerVelZ[c][1] - cornerVelZ[xc][1] + cornerVelZ[c][2] - cornerVelZ[xc][2] + cornerVelZ[c][3] - cornerVelZ[xc][3])) + ((cornerVelX[c][0] - cornerVelX[xc][0] + cornerVelX[c][1] - cornerVelX[xc][1] + cornerVelX[c][2] - cornerVelX[xc][2] + cornerVelX[c][3] - cornerVelX[xc][3]) * (cornerVelX[c][0] - cornerVelX[xc][0] + cornerVelX[c][1] - cornerVelX[xc][1] + cornerVelX[c][2] - cornerVelX[xc][2] + cornerVelX[c][3] - cornerVelX[xc][3]))) / 16);
		var arad = 70;
		for (var i = 0; i < 4; i++) {
			var gotcol = false;
			for (var j = 0; j < 4; j++) {
				if ((rpy(kx[i], xkx[j], ky[i], xky[j], kz[i], xkz[j]) < ((crad + arad) * (carDefinition.comprad[car[xc].typ] + carDefinition.comprad[car[c].typ])))) {
					if (Math.abs(cornerVelX[c][i] * carDefinition.moment[car[c].typ]) > Math.abs(cornerVelX[xc][j] * carDefinition.moment[car[xc].typ])) {
						var tm = (cornerVelX[xc][j] * carDefinition.revpush[car[c].typ]);
						if (tm > 30) {
							tm = 30;
						}
						if (tm < -30) {
							tm = -30;
						}
						var vctm = (cornerVelX[c][i] * carDefinition.push[car[c].typ]);
						if (vctm > 30) {
							vctm = 30;
						}
						if (vctm < -30) {
							vctm = -30;
						}
						cornerVelX[xc][j] += vctm;
						if (c == 0) {
							colidim[xc] = true;
						}
						regn(0, j, vctm * carDefinition.moment[car[c].typ], xc);
						if (colidim[xc]) {
							colidim[xc] = false;
						}
						cornerVelX[c][i] -= tm;
						regn(0, i, -tm * carDefinition.moment[car[c].typ], c);
						cornerVelY[c][i] += carDefinition.revlift[car[c].typ];
						if (c == 0) {
							colidim[xc] = true;
						}
						regn(2, j, (carDefinition.revlift[car[c].typ] * 7), xc);
						if (colidim[xc]) {
							colidim[xc] = false;
						}
						if (Math.random() > Math.random()) {
							sprks(car[c].typ, ((kx[i] + xkx[j]) / 2), ((ky[i] + xky[j]) / 2), ((kz[i] + xkz[j]) / 2), ((cornerVelX[xc][j] + cornerVelX[c][i]) / 4), ((cornerVelY[xc][j] + cornerVelY[c][i]) / 4), ((cornerVelZ[xc][j] + cornerVelZ[c][i]) / 4), 2);
						}
					}
					if (Math.abs(cornerVelZ[c][i] * carDefinition.moment[car[c].typ]) > Math.abs(cornerVelZ[xc][j] * carDefinition.moment[car[xc].typ])) {
						var tm = (cornerVelZ[xc][j] * carDefinition.revpush[car[c].typ]);
						if (tm > 30) {
							tm = 30;
						}
						if (tm < -30) {
							tm = -30;
						}
						var vctm = (cornerVelZ[c][i] * carDefinition.push[car[c].typ]);
						if (vctm > 30) {
							vctm = 30;
						}
						if (vctm < -30) {
							vctm = -30;
						}
						cornerVelZ[xc][j] += vctm;
						if (c == 0) {
							colidim[xc] = true;
						}
						regn(1, j, vctm * carDefinition.moment[car[c].typ], xc);
						if (colidim[xc]) {
							colidim[xc] = false;
						}
						cornerVelZ[c][i] -= tm;
						regn(1, i, -tm * carDefinition.moment[car[c].typ], c);
						cornerVelY[c][i] += carDefinition.revlift[car[c].typ];
						if (c == 0) {
							colidim[xc] = true;
						}
						regn(2, j, (carDefinition.revlift[car[c].typ] * 7), xc);
						if (colidim[xc]) {
							colidim[xc] = false;
						}
						if (Math.random() > Math.random()) {
							sprks(car[c].typ, ((kx[i] + xkx[j]) / 2), ((ky[i] + xky[j]) / 2), ((kz[i] + xkz[j]) / 2), ((cornerVelX[xc][j] + cornerVelX[c][i]) / 4), ((cornerVelY[xc][j] + cornerVelY[c][i]) / 4), ((cornerVelZ[xc][j] + cornerVelZ[c][i]) / 4), 2);
						}
					}
					if (c == 0) {
						lastcolido[xc] = 70;
					}
					if (xc == 0) {
						lastcolido[c] = 70;
					}
					cornerVelY[xc][j] += carDefinition.lift[car[c].typ];
					gotcol = true;
				}
			}
			if ((!gotcol) && (carIsGrounded[c]) && (carIsGrounded[xc])) {
				var intrsct = false;
				var aro = Math.abs(((xkx[1] - xkx[0]) * (xkz[2] - xkz[0])) - ((xkx[2] - xkx[0]) * (xkz[1] - xkz[0])));
				var ar1 = Math.abs(((xkx[0] - kx[i]) * (xkz[1] - kz[i])) - ((xkx[1] - kx[i]) * (xkz[0] - kz[i])));
				var ar2 = Math.abs(((xkx[1] - kx[i]) * (xkz[2] - kz[i])) - ((xkx[2] - kx[i]) * (xkz[1] - kz[i])));
				var ar3 = Math.abs(((xkx[2] - kx[i]) * (xkz[0] - kz[i])) - ((xkx[0] - kx[i]) * (xkz[2] - kz[i])));
				if ((ar1 + ar2 + ar3) < (aro + 10)) {
					intrsct = true;
				}
				if (!intrsct) {
					aro = Math.abs(((xkx[1] - xkx[3]) * (xkz[2] - xkz[3])) - ((xkx[2] - xkx[3]) * (xkz[1] - xkz[3])));
					ar1 = Math.abs(((xkx[3] - kx[i]) * (xkz[1] - kz[i])) - ((xkx[1] - kx[i]) * (xkz[3] - kz[i])));
					ar2 = Math.abs(((xkx[1] - kx[i]) * (xkz[2] - kz[i])) - ((xkx[2] - kx[i]) * (xkz[1] - kz[i])));
					ar3 = Math.abs(((xkx[2] - kx[i]) * (xkz[3] - kz[i])) - ((xkx[3] - kx[i]) * (xkz[2] - kz[i])));
					if ((ar1 + ar2 + ar3) < (aro + 10)) {
						intrsct = true;
					}
				}
				if (intrsct) {
					var j = 0;
					var closj = rpy(kx[i], xkx[0], ky[i], xky[0], kz[i], xkz[0]);
					for (var k = 1; k < 4; k++) {
						pyclos = rpy(kx[i], xkx[k], ky[i], xky[k], kz[i], xkz[k]);
						if (pyclos < closj) {
							closj = pyclos;
							j = k;
						}
					}
					if (Math.abs(cornerVelX[c][i] * carDefinition.moment[car[c].typ]) > Math.abs(cornerVelX[xc][j] * carDefinition.moment[car[xc].typ])) {
						var tm = (cornerVelX[xc][j] * carDefinition.revpush[car[c].typ]);
						if (tm > 30) {
							tm = 30;
						}
						if (tm < -30) {
							tm = -30;
						}
						var vctm = (cornerVelX[c][i] * carDefinition.push[car[c].typ]);
						if (vctm > 30) {
							vctm = 30;
						}
						if (vctm < -30) {
							vctm = -30;
						}
						cornerVelX[xc][j] += vctm;
						if (c == 0) {
							colidim[xc] = true;
						}
						regn(0, j, vctm * carDefinition.moment[car[c].typ], xc);
						if (colidim[xc]) {
							colidim[xc] = false;
						}
						cornerVelX[c][i] -= tm;
						regn(0, i, -tm * carDefinition.moment[car[c].typ], c);
						cornerVelY[c][i] += carDefinition.revlift[car[c].typ];
						if (c == 0) {
							colidim[xc] = true;
						}
						regn(2, j, (carDefinition.revlift[car[c].typ] * 7), xc);
						if (colidim[xc]) {
							colidim[xc] = false;
						}
						if (Math.random() > Math.random()) {
							sprks(car[c].typ, ((kx[i] + xkx[j]) / 2), ((ky[i] + xky[j]) / 2), ((kz[i] + xkz[j]) / 2), ((cornerVelX[xc][j] + cornerVelX[c][i]) / 4), ((cornerVelY[xc][j] + cornerVelY[c][i]) / 4), ((cornerVelZ[xc][j] + cornerVelZ[c][i]) / 4), 2);
						}
					}
					if (Math.abs(cornerVelZ[c][i] * carDefinition.moment[car[c].typ]) > Math.abs(cornerVelZ[xc][j] * carDefinition.moment[car[xc].typ])) {
						var tm = (cornerVelZ[xc][j] * carDefinition.revpush[car[c].typ]);
						if (tm > 30) {
							tm = 30;
						}
						if (tm < -30) {
							tm = -30;
						}
						var vctm = (cornerVelZ[c][i] * carDefinition.push[car[c].typ]);
						if (vctm > 30) {
							vctm = 30;
						}
						if (vctm < -30) {
							vctm = -30;
						}
						cornerVelZ[xc][j] += vctm;
						if (c == 0) {
							colidim[xc] = true;
						}
						regn(1, j, vctm * carDefinition.moment[car[c].typ], xc);
						if (colidim[xc]) {
							colidim[xc] = false;
						}
						cornerVelZ[c][i] -= tm;
						regn(1, i, -tm * carDefinition.moment[car[c].typ], c);
						cornerVelY[c][i] += carDefinition.revlift[car[c].typ];
						if (c == 0) {
							colidim[xc] = true;
						}
						regn(2, j, (carDefinition.revlift[car[c].typ] * 7), xc);
						if (colidim[xc]) {
							colidim[xc] = false;
						}
						if (Math.random() > Math.random()) {
							sprks(car[c].typ, ((kx[i] + xkx[j]) / 2), ((ky[i] + xky[j]) / 2), ((kz[i] + xkz[j]) / 2), ((cornerVelX[xc][j] + cornerVelX[c][i]) / 4), ((cornerVelY[xc][j] + cornerVelY[c][i]) / 4), ((cornerVelZ[xc][j] + cornerVelZ[c][i]) / 4), 2);
						}
					}
					if (c == 0) {
						lastcolido[xc] = 70;
					}
					if (xc == 0) {
						lastcolido[c] = 70;
					}
					cornerVelY[xc][j] += carDefinition.lift[car[c].typ];
				}
			}
		}
	}
}
colidim = [];
for (var iterationNumber = 0; iterationNumber < ncars; iterationNumber++) { //set 1 to 0 for the ai to race instead
	colidim[iterationNumber] = false;
}
function regn(nr, k, mag, c) {
	if (gameState == 7) {
		mag *= carDefinition.dammult[car[c].typ];
	}
	if (Math.abs(mag) > 10) {
		if (gameState == 7) {
			repcar[c].regat[repcar[c].nreg] = 430;
			repcar[c].regnr[repcar[c].nreg] = nr;
			repcar[c].regk[repcar[c].nreg] = k;
			repcar[c].regmag[repcar[c].nreg] = mag;
			repcar[c].regmtch[repcar[c].nreg] = carIsGrounded[c];
			repcar[c].nreg++;
		}
		if (mag > 10) {
			mag -= 10;
		}
		if (mag < -10) {
			mag += 10;
		}
		var zsing = 0,
		xsing = 0;
		var nr2stop = false;
		if (nr == 2) {
			nr2stop = true;
			var rzy = car[c].zy,
			rxy = car[c].xy;
			while (rzy < 360) {
				rzy += 360;
			}
			while (rzy > 360) {
				rzy -= 360;
			}
			if ((rzy < 210) && (rzy > 150)) {
				zsing = -1;
			}
			if ((rzy > 330) || (rzy < 30)) {
				zsing = 1;
			}
			while (rxy < 360) {
				rxy += 360;
			}
			while (rxy > 360) {
				rxy -= 360;
			}
			if ((rxy < 210) && (rxy > 150)) {
				xsing = -1;
			}
			if ((rxy > 330) || (rxy < 30)) {
				xsing = 1;
			}
			if ((xsing * zsing) == 0 || carIsGrounded[c]) {
				nr2stop = false;
			}
			if ((xsing * zsing) == -1) {
				if (nbsq[c] > 0) {
					nr2stop = false;
					nr = 3;
					nbsq[c] = 0;
				} else {
					nbsq[c]++;
				}
			}
			if ((gameState == 7) && (c == 0 || colidim[c])) {
				crashsnd(mag, (xsing * zsing));
			}
		} else {
			if ((gameState == 7) && (c == 0 || colidim[c])) {
				crashsnd(mag, 0);
			}
		}
		var rad = carobj[car[c].typ];
		// --- BYPASS DEFORMATION FOR LEGACY .RAD MODELS ---
		if (rad.isLegacyRad) {
			if (gameState == 7) {
				// Accumulate damage mathematically so the wasted/health systems work
				//if (!calcDamageWithTris) {
					//hitmag[c] += (Math.abs(mag) * 2.5);
				//}
				//console.log("nr value: " + nr);
				//console.log("pyo keyx: " + pyo(car[c].keyx[k]));
				//console.log("pyo keyz: " + pyo(car[c].keyz[k]));
			}
			//return;
		}
		if (!nr2stop) {
			if (gameState == 7) {
				var damMag = Math.abs(mag);
				if (nr == 2) {
					var tiltScale = Math.abs(msin(car[c].zy)) + Math.abs(msin(car[c].xy));
					if (tiltScale > 1.0) tiltScale = 1.0;
					damMag *= tiltScale;
				}
				hitmag[c] += damMag * 2.5;
			}

			if (animateCrashes && rad.deformVerts && rad.restWebglVerts) {
				var verts = rad.deformVerts;
				var rest = rad.restWebglVerts;
				var vCount = verts.length / 3;
				var tsq = 0, nsq = 0;
				var chipsThisHit = 0;
				var deformedAny = false;

				var clrad = carDefinition.clrad[car[c].typ];
				var kx = car[c].keyx[k];
				var kz = car[c].keyz[k];
				var flipy = carDefinition.flipy[car[c].typ];
				var maxSq = carDefinition.msquash[car[c].typ];

				var dx0 = mcos(car[c].xz) * mcos(car[c].xy);
				var dz0 = msin(car[c].xz) * mcos(car[c].zy);
				var dx1 = msin(car[c].xz) * mcos(car[c].xy);
				var dz1 = mcos(car[c].xz) * mcos(car[c].zy);
				var dx2 = msin(car[c].xy);
				var dz2 = msin(car[c].zy);

				for (var i = 0; i < vCount; i++) {
					var i3 = i * 3;
					var vx = verts[i3], vy = verts[i3 + 1], vz = verts[i3 + 2];
					// Deterministic 0..1 factor from rest position so coincident seam vertices stay welded
					var rx = rest[i3], ry = rest[i3 + 1], rz = rest[i3 + 2];
					var rHash = Math.abs(Math.sin(rx * 12.9898 + ry * 78.233 + rz * 37.719));
					rHash -= Math.floor(rHash);

					if (nr < 3 && pyo(kx, vx, kz, vz) < clrad) {
						var tmag = (mag / 30) * Math.random() * crashExaggeration;
						if (nr == 0) {
							verts[i3 + 2] -= tmag * dz0;
							verts[i3]     += tmag * dx0;
						} else if (nr == 1) {
							verts[i3 + 2] += tmag * dz1;
							verts[i3]     += tmag * dx1;
						} else if (nr == 2) {
							verts[i3 + 2] -= tmag * dz2;
							verts[i3]     += tmag * dx2;
						}
						deformedAny = true;

						if (chipsThisHit < 10 && Math.abs(tmag) > 0.1 && Math.random() > 0.91 && gameState != 9) {
							chipaway(c, verts[i3], verts[i3 + 1], verts[i3 + 2], tmag, i);
							chipsThisHit++;
						}
					}
					if (nr == 3 && (Math.abs(vy - flipy - squash[c]) < (maxSq * 3) || vy > flipy + squash[c]) && Math.abs(squash[c]) < maxSq) {
						var tmag3 = (mag / 15) * rHash;
						verts[i3 + 1] -= tmag3;
						tsq -= tmag3;
						nsq++;
						deformedAny = true;

						if (chipsThisHit < 4 && Math.abs(tmag3) > 0.1 && Math.random() > 0.91 && gameState != 9) {
							chipaway(c, verts[i3], verts[i3 + 1], verts[i3 + 2], tmag3, i);
							chipsThisHit++;
						}
					}
				}
				if (nr == 3 && nsq > 0) squash[c] += (tsq / nsq);

				if (deformedAny) {
					gl.bindBuffer(gl.ARRAY_BUFFER, rad.vbuf);
					gl.bufferSubData(gl.ARRAY_BUFFER, 0, verts);
				}
			}
		}
	}
}
function burn(c) {
	var rad = carobj[car[c].typ];
	if (rad.isLegacyRad || !rad.livePixels) return;

	var pixels = rad.livePixels;
	var len = textureResolution * textureResolution * 4;
	for (var p = bshft[c]; p < len; p += 12) {
		pixels[p] = (14 + (pixels[p] * 0.6667)) | 0;
		pixels[p + 1] = (4 + (pixels[p + 1] * 0.6667)) | 0;
		pixels[p + 2] = (pixels[p + 2] * 0.6667) | 0;
	}
	gl.bindTexture(gl.TEXTURE_2D, rad.texture[1]);
	gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, textureResolution, textureResolution, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
	gl.generateMipmap(gl.TEXTURE_2D);

	bshft[c] += 4;
	if (bshft[c] == 12) bshft[c] = 0;
}
function chipburn(c) {
	var rad = carobj[car[c].typ];
	// --- BYPASS FOR LEGACY .RAD MODELS ---
	if (rad.isLegacyRad) {
		return;
	}
	for (var i = 0; i < rad.ni; i++) {
		if ((Math.random() > Math.random()) && (Math.random() > Math.random())) {
			car[c].ctxl[0] = Math.random();
			car[c].ctxl[1] = Math.random();
			if (animateCrashes) chipaway(c, rad.dvert[(i * 3)], rad.dvert[((i * 3) + 1)], rad.dvert[((i * 3) + 2)], (0.1 + (Math.random() * 0.2)));
		}
	}
}
function fixcar(c) {
	var rad = carobj[car[c].typ];
	if (rad.deformVerts && rad.restWebglVerts && rad.vbuf) {
		rad.deformVerts.set(rad.restWebglVerts);
		gl.bindBuffer(gl.ARRAY_BUFFER, rad.vbuf);
		gl.bufferSubData(gl.ARRAY_BUFFER, 0, rad.deformVerts);
	}
	if (rad.isLegacyRad) {
		return;
	}
	if (rad.cleanPixels && rad.livePixels && rad.texture && rad.texture[1]) {
		rad.livePixels.set(rad.cleanPixels);
		gl.bindTexture(gl.TEXTURE_2D, rad.texture[1]);
		gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, textureResolution, textureResolution, gl.RGBA, gl.UNSIGNED_BYTE, rad.livePixels);
		gl.generateMipmap(gl.TEXTURE_2D);
	}
}
function rotomat(xp, yp, an) {
	if (an != 0) {
		for (var i = 0; i < 3; i++) {
			var xptmp = xp[i];
			xp[i] = ((xp[i] * mcos(an)) - (yp[i] * msin(an)));
			yp[i] = ((xptmp * msin(an)) + (yp[i] * mcos(an)));
		}
	}
}
function rotate(xp, yp, cx, cy, an, n) {
	if (an != 0) {
		for (var i = 0; i < n; i++) {
			var xptmp = xp[i];
			xp[i] = cx + (((xp[i] - cx) * mcos(an)) - ((yp[i] - cy) * msin(an)));
			yp[i] = cy + (((xptmp - cx) * msin(an)) + ((yp[i] - cy) * mcos(an)));
		}
	}
}
function mcos(an) {
	return Math.cos(an * Math.PI / 180);
}
function msin(an) {
	return Math.sin(an * Math.PI / 180);
}
function pyo(x1, x2, z1, z2) {
	return (((x1 - x2) * (x1 - x2)) + ((z1 - z2) * (z1 - z2)));
}
function rpy(x1, x2, y1, y2, z1, z2) {
	return (((x1 - x2) * (x1 - x2)) + ((y1 - y2) * (y1 - y2)) + ((z1 - z2) * (z1 - z2)));
}
var mutegame = false;
var mutemusic = false;
var mutedmusic = false;
var omutemusic = false;
var omutegame = false;
var mutestart = false;
var gpat = 4;
var gotgamepad = false;
var gpress = [0, 0, 0, 0, 0, 0, 0, 0];
var gparr = false;
var needrotate = false;
var totime = 0, nfr = 0, actat = 20, ltime = -1;
/*var m = 0.7 (default) 0.75;*/
var frgm = 0;
var canw = 1280, canh = 720, tcanh = 720;
var mw = 1, mh = 1;
var avm = 1;
var adm = 0;
var gameState = 0;
// --- MASTER LOOP & LERP UTILITIES ---
var physicsAccumulator = 0;
var lastFrameTime = performance.now();
//var physicsMultiplier = 0.75; // physics speed!
window.targetTPS = 60; // 26.67 = classic default, 53.33 = exact 2x, 56 = 56 TPS
window.targetTPS = 60; // 26.67 = classic default, 53.33 = exact 2x, 56 = 56 TPS
var PHYSICS_TICK_MS = 1000.0 / window.targetTPS;
var physicsMultiplier = PHYSICS_TICK_MS / 50.0; // Keeps 1.0x real-time physics speed at any TPS!
var tpsScale = physicsMultiplier / 0.7;		// 1.0 at 26.67 TPS, ~0.476 at 56 TPS
var engineStarted = false;

var pcamx = 0, pcamy = 0, pcamz = 0;
var pcamxz = 0, pcamzy = 0;
var pFieldOfView = (55 * Math.PI) / 180;
window.globalFieldOfView = (55 * Math.PI) / 180;

function lerp(a, b, t) { return a + (b - a) * t; }
function lerpAngle(a, b, t) {
	var d = b - a;
	while (d > 180) d -= 360;
	while (d < -180) d += 360;
	return a + d * t;
}
var _tempMat = new Float32Array(16);
function lerpMat(a, b, t) {
	if (!a || !b) return b;
	for (var i = 0; i < 16; i++) _tempMat[i] = a[i] + (b[i] - a[i]) * t;
	return _tempMat;
}

// --- MASTER LOOP & LERP UTILITIES ---
//window.smoothRendering = false;
//window.targetFPS = 60; // Set to 60, 144, 30, etc. Set to 0 to uncap (monitor refresh rate).
window.useExtrapolation = false; // Keep false! Extrapolation reduces delay but causes physics jitter.
window.targetFPS = 0; 
window.showFPS = true;

var physicsAccumulator = 0;
var lastFrameTime = performance.now();
var lastRenderTime = performance.now();
var engineStarted = false;

// --- NEW FPS TRACKING VARIABLES ---
var fpsFrameCount = 0;
var fpsLastTime = performance.now();
var currentFPS = 0;

var pcamx = 0, pcamy = 0, pcamz = 0;
var pcamxz = 0, pcamzy = 0;
var pFieldOfView = (55 * Math.PI) / 180;
window.globalFieldOfView = (55 * Math.PI) / 180;

function lerp(a, b, t) { 
	if (!window.smoothRendering) return b; // 100% Raw State
	if (window.useExtrapolation) return b + (b - a) * t; 
	return a + (b - a) * t; 
}

function lerpAngle(a, b, t) {
	if (!window.smoothRendering) return b; // 100% Raw State
	var d = b - a;
	while (d > 180) d -= 360;
	while (d < -180) d += 360;
	if (window.useExtrapolation) return b + d * t;
	return a + d * t;
}

var _tempMat = new Float32Array(16);
function lerpMat(a, b, t) {
	if (!b) return a;
	if (!window.smoothRendering || !a) return b; // 100% Raw State
	for (var i = 0; i < 16; i++) {
		if (window.useExtrapolation) _tempMat[i] = b[i] + (b[i] - a[i]) * t;
		else _tempMat[i] = a[i] + (b[i] - a[i]) * t;
	}
	return _tempMat;
}

function savePreviousStates() {
	// 1. Always save the camera
	pcamx = camx; pcamy = camy; pcamz = camz;
	pcamxz = camxz; pcamzy = camzy;
	pFieldOfView = window.globalFieldOfView;

	// 2. Skip caching heavy 3D game objects during Loading (0) or Main Menu (1)
	if (typeof gameState === 'undefined' || gameState < 2) return;

	// 3. Safely cache Racing Cars, their Shadows, and their Wheels
	// 3. Safely cache Racing Cars, their Shadows, and their Wheels
	if (typeof ncars !== 'undefined' && typeof car !== 'undefined') {
		for (var c = 0; c < ncars; c++) {
			if (!car[c]) continue;
			
			car[c].px = car[c].x; car[c].py = car[c].y; car[c].pz = car[c].z;
			if (!car[c].pmat) car[c].pmat = new Float32Array(16);
			if (car[c].mat) for (var i=0; i<16; i++) car[c].pmat[i] = car[c].mat[i];

			if (car[c].shad) {
				var cs = car[c].shad;
				cs.px = cs.x; cs.py = cs.y; cs.pz = cs.z;
				if (!cs.pmat) cs.pmat = new Float32Array(16);
				if (cs.mat) for (var j=0; j<16; j++) cs.pmat[j] = cs.mat[j];
			}
			if (car[c].whl) {
				for (var w = 0; w < car[c].whl.length; w++) {
					var wh = car[c].whl[w];
					if (!wh) continue;
					wh.px = wh.x; wh.py = wh.y; wh.pz = wh.z;
					if (!wh.pmat) wh.pmat = new Float32Array(16);
					if (wh.mat) for (var j=0; j<16; j++) wh.pmat[j] = wh.mat[j];
				}
				if (car[c].whl.legacyWheels) {
					for (var v = 0; v < car[c].whl.legacyWheels.length; v++) {
						var lW = car[c].whl.legacyWheels[v];
						if (!lW) continue;
						lW.px = lW.x; lW.py = lW.y; lW.pz = lW.z;
						if (!lW.pmat) lW.pmat = new Float32Array(16);
						if (lW.mat) for (var j=0; j<16; j++) lW.pmat[j] = lW.mat[j];
					}
				}
			}
		}
		if (gameState >= 7 && gameState <= 10) {
			if (typeof obo !== 'undefined') {
				for (var i = 0; i < nb; i++) {
					if (!obo[i]) continue;
					obo[i].px = obo[i].x; obo[i].py = obo[i].y; obo[i].pz = obo[i].z;
					if (!obo[i].pmat) obo[i].pmat = new Float32Array(16);
					if (obo[i].mat) for (var j=0; j<16; j++) obo[i].pmat[j] = obo[i].mat[j];
				}
			}
			return;
		}
	}
	
	// 4. Cache ALL 19 Sets of Menu Wheels (Crucial for Car Select!)
	if (typeof whl !== 'undefined') {
		for (var i = 0; i < 19; i++) {
			if (!whl[i]) continue;
			for (var w = 0; w < whl[i].length; w++) {
				var wh = whl[i][w];
				if (!wh) continue;
				wh.px = wh.x; wh.py = wh.y; wh.pz = wh.z;
				if (!wh.pmat) wh.pmat = new Float32Array(16);
				if (wh.mat) for (var j=0; j<16; j++) wh.pmat[j] = wh.mat[j];
			}
			if (whl[i].legacyWheels) {
				for (var v = 0; v < whl[i].legacyWheels.length; v++) {
					var lW = whl[i].legacyWheels[v];
					if (!lW) continue;
					lW.px = lW.x; lW.py = lW.y; lW.pz = lW.z;
					if (!lW.pmat) lW.pmat = new Float32Array(16);
					if (lW.mat) for (var j=0; j<16; j++) lW.pmat[j] = lW.mat[j];
				}
			}
		}
	}
	
	// 5. Safely cache Car Models and Shadows
	if (typeof carobj !== 'undefined' && typeof shad !== 'undefined') {
		for (var i = 0; i < 19; i++) {
			var objs = [carobj[i], shad[i]];
			for (var o = 0; o < objs.length; o++) {
				var obj = objs[o];
				if (!obj) continue;
				obj.px = obj.x; obj.py = obj.y; obj.pz = obj.z;
				if (!obj.pmat) obj.pmat = new Float32Array(16);
				if (obj.mat) for (var j=0; j<16; j++) obj.pmat[j] = obj.mat[j];
			}
		}
	}
	
	// 6. Safely cache Track Pieces
	if (typeof nb !== 'undefined' && typeof obo !== 'undefined') {
		for (var i = 0; i < nb; i++) {
			if (!obo[i]) continue;
			obo[i].px = obo[i].x; obo[i].py = obo[i].y; obo[i].pz = obo[i].z;
			if (!obo[i].pmat) obo[i].pmat = new Float32Array(16);
			if (obo[i].mat) for (var j=0; j<16; j++) obo[i].pmat[j] = obo[i].mat[j];
		}
	}

	// 7. Cache Menu Smoke (Smooths out Car Select!)
	if (typeof smoke !== 'undefined') {
		for (var i = 0; i < smoke.length; i++) {
			if (!smoke[i]) continue;
			smoke[i].px = smoke[i].x; smoke[i].py = smoke[i].y; smoke[i].pz = smoke[i].z;
			if (!smoke[i].pmat) smoke[i].pmat = new Float32Array(16);
			if (smoke[i].mat) for(var j=0; j<16; j++) smoke[i].pmat[j] = smoke[i].mat[j];
		}
	}
}

function mainEngineLoop(currentTime) {
	requestAnimationFrame(mainEngineLoop);

	if (!currentTime) currentTime = performance.now();
	var dt = currentTime - lastFrameTime;
	lastFrameTime = currentTime;

	if (dt > 250) dt = 250; 

	// --- 1. UNCAPPED INPUT & WINDOW POLLING ---
	var dpr = window.devicePixelRatio || 1;
	var physicalWidth = Math.floor(window.innerWidth * dpr);
	var physicalHeight = Math.floor(window.innerHeight * dpr);

	var scale = 1.0 / (window.pixelScale || 1);
	var targetWidth = Math.max(320, Math.floor(window.innerWidth * scale));
	var targetHeight = Math.max(200, Math.floor(window.innerHeight * scale));

	if (canw != targetWidth || tcanh != targetHeight) {
		canw = targetWidth;
		canh = targetHeight;
		tcanh = canh;

		if (canh > canw) { canh = canw; needrotate = true; } else { needrotate = false; }

		mw = (canw / 1280);
		mh = (canh / 720);
		avm = ((mw + mh) / 2);
		adm = (((canw / canh) - 1.777) * 76);

		window.inputScaleX = canw / window.innerWidth;
		window.inputScaleY = tcanh / window.innerHeight;

		canvas3D.width = canw;
		canvas3D.height = canh;
		canvas3D.style.width = window.innerWidth + "px";
		canvas3D.style.height = window.innerHeight + "px";
		canvas3D.style.imageRendering = "pixelated";

		canvas2D.width = canw;
		canvas2D.height = tcanh;
		canvas2D.style.width = window.innerWidth + "px";
		canvas2D.style.height = window.innerHeight + "px";
		canvas2D.style.imageRendering = "pixelated";

		gl.viewport(0, 0, canw, canh);
		gofullscreen = false;
	}

	if (gotgamepad) {
		var gp = navigator.getGamepads();
		for (var i = 0; i < gp.length; i++) {
			if (gpress[i] == null) gpress[i] = 0;
			if (gp[i] != null && gp[i].connected) {
				var aleft = false, aright = false, aup = false, adown = false;
				if (Math.abs(gp[i].axes[0]) > 0.1) { if (gp[i].axes[0] < 0) aleft = true; else aright = true; }
				if (Math.abs(gp[i].axes[2]) > 0.1) { if (gp[i].axes[2] < 0) aleft = true; else aright = true; }
				if (Math.abs(gp[i].axes[1]) > 0.1) { if (gp[i].axes[1] < 0) aup = true; else adown = true; }
				if (Math.abs(gp[i].axes[3]) > 0.1) { if (gp[i].axes[3] < 0) aup = true; else adown = true; }
				
				if (gp[i].buttons[0].pressed || aup) { u[0].up = true; gpress[i] = 10; } else if (gpress[i]) u[0].up = false;
				if (gp[i].buttons[2].pressed || adown) { u[0].down = true; gpress[i] = 10; } else if (gpress[i]) u[0].down = false;
				if (gp[i].buttons[3].pressed || aleft) { u[0].left = true; gpress[i] = 10; } else if (gpress[i]) u[0].left = false;
				if (gp[i].buttons[1].pressed || aright) { u[0].right = true; gpress[i] = 10; } else if (gpress[i]) u[0].right = false;
				
				if (gp[i].buttons.length > 7) {
					if (gp[i].buttons[4].pressed) { if (!gparr) { u[0].arrace = !u[0].arrace; gparr = true; } gpress[i] = 10; } else if (gpress[i]) gparr = false;
					if (gp[i].buttons[5].pressed) { u[0].handb = true; gpress[i] = 10; } else if (gpress[i]) u[0].handb = false;
					if (gp[i].buttons[6].pressed) { lookback = -1; gpress[i] = 10; } else if (gpress[i] && lookback == -1) lookback = 0;
					if (gp[i].buttons[7].pressed) { lookback = 1; gpress[i] = 10; } else if (gpress[i] && lookback == 1) lookback = 0;
				}
				var penter = false;
				for (var k = 8; k < gp[i].buttons.length; k++) if (gp[i].buttons[k].pressed) penter = true;
				if (penter) { if (!enter) enter = 1; gpress[i] = 10; } else if (gpress[i] && enter) enter = 0;
				if (gpress[i]) gpress[i]--;
			}
		}
	}
	// ------------------------------------------

	// Snap near-16.67ms vsync jitter (e.g. 59.94Hz = 16.683ms or 16.4ms) to avoid 0-tick/2-tick beat stutter
	if (Math.abs(dt - PHYSICS_TICK_MS) < 1.5 && physicsAccumulator < PHYSICS_TICK_MS * 0.5) {
		dt = PHYSICS_TICK_MS;
	}
	physicsAccumulator += dt;

	// --- 2. FIXED LOGIC STEP ---
	var ranTick = false;
	var ticksThisFrame = 0;
	while (physicsAccumulator >= PHYSICS_TICK_MS && ticksThisFrame < 3) {
		doGameTick();
		physicsAccumulator -= PHYSICS_TICK_MS;
		ranTick = true;
		ticksThisFrame++;
	}
	if (ticksThisFrame === 3 && physicsAccumulator > PHYSICS_TICK_MS) {
		physicsAccumulator = 0; // Prevent spiral of death after a major pause
	}

	if (!window.smoothRendering && ranTick) {
		render();
		updateFPSCounter(currentTime);
	}

	// --- 3. DECOUPLED SMOOTH RENDERING ---
	// If smooth rendering is ON, we ignore the logic rate and render at the display's native rate
	if (window.smoothRendering) {
		if (window.targetFPS > 0) {
			var renderInterval = 1000.0 / window.targetFPS;
			var dtRender = currentTime - lastRenderTime;
			if (dtRender < renderInterval) return;
			lastRenderTime = currentTime - (dtRender % renderInterval);
		} else {
			lastRenderTime = currentTime;
		}

		render(); 
		updateFPSCounter(currentTime);
	}
}

function updateFPSCounter(currentTime) {
	if (window.showFPS) {
		fpsFrameCount++;
		if (currentTime - fpsLastTime >= 1000) {
			currentFPS = fpsFrameCount;
			fpsFrameCount = 0;
			fpsLastTime = currentTime;
			
			var fpsDiv = document.getElementById("nfmFpsCounter");
			if (!fpsDiv) {
				fpsDiv = document.createElement("div");
				fpsDiv.id = "nfmFpsCounter";
				fpsDiv.style.position = "absolute";
				fpsDiv.style.top = "10px";
				fpsDiv.style.left = "10px";
				fpsDiv.style.color = "#00FF00";
				fpsDiv.style.fontFamily = "monospace";
				fpsDiv.style.fontSize = "24px";
				fpsDiv.style.fontWeight = "bold";
				fpsDiv.style.textShadow = "2px 2px 0px #000";
				fpsDiv.style.zIndex = "9999";
				fpsDiv.style.pointerEvents = "none";
				document.body.appendChild(fpsDiv);
			}
			fpsDiv.style.display = "block";
			fpsDiv.innerText = currentFPS + " FPS";
		}
	} else {
		var fpsDiv = document.getElementById("nfmFpsCounter");
		if (fpsDiv) fpsDiv.style.display = "none";
	}
}


// Kickstart engine at bottom of file or in init()
if (!engineStarted) {
	engineStarted = true;
	requestAnimationFrame(mainEngineLoop);
}

function doGameTick() {
	if (window.smoothRendering) {
		savePreviousStates();
	}
	if (gameState == 0) {
		loaddata();
	}
	if (gameState == 1) {
		drawmain();
	}
	if (gameState == 2) {
		carselect();
	}
	if (gameState == 3) {
		stageloading();
	}
	if (gameState == 4) {
		stageselect();
	}
	if (gameState == 5) {
		gameinstructions();
	}
	if (gameState == 7 || gameState == 8 || gameState == 9 || gameState == 10) {
		gameworks();
	}
	if (gameState == 11) {
		pausedgame();
	}
	if (gameState == 12) {
		endgame();
		unlockedcar();
	}
	if (gameState == 13) {
		resetgame();
	}
	if (gameState == 14) {
		rd.fillStyle = "#15190D";
		rd.fillRect(0, 0, canw, canh);
		//hmm
	}
	if (mutemusic) {
		if (!mutedmusic) {
			pausemusic();
			mutedmusic = true;
		}
	} else {
		if (mutedmusic) {
			resumemusic();
			mutedmusic = false;
		}
	}
	if (needrotate) {
		rd.fillStyle = "#15190D";
		rd.fillRect(0, canh, canw, (tcanh - canh));
		if (isphone) {
			var rwd = 95;
			var rhd = 105;
			if (rwd > (canw * 0.9)) {
				rhd = (rhd * ((canw * 0.9) / rwd));
				rwd = (canw * 0.9);
			}
			rd.drawImage(rosize, ((canw * 0.5) - (rwd * 0.5)), (canh + (rhd * 0.4)), rwd, rhd);
		}
	}
	if (frgm >= physicsMultiplier) {
		frgm -= 1;
	}
	frgm += physicsMultiplier;
}
var interaud = null;
var interaudstat = 0;
var firstinterplay = true;
function playMainMenuMusic() {
	stageMusicPlaying = false;
	window.chiptune.config.stereoSeparation = 0;
	interaud = window.chiptune.load("data/music/dreams_of_glory.s3m");
	try {
		if (interaudstat == 0) {

			interaud.volume = 1;
			interaud.loop = true;
		}
		interaud.volume = 0.6;
		if (!mutemusic) {
			if ((!isios) || (!firstinterplay)) {
				interaud.play();
			}
		}
		if (mutemusic) {
			window.chiptune.pause();
		}
		firstinterplay = false;
	} catch (e) {}
	interaudstat = 1;
}
function pauseMainMenuMusic() {
	if (interaudstat == 1) {
		window.chiptune.pause();
		interaudstat = 2;
	}
}
var stageaud = null;
var stageaudstat = 0;
var laststageaud = -1;

function playStageMusic() {
	stageMusicPlaying = true;
	try {
		var playedbefore = false;
		// --- NEW: Custom Music Override ---
		if (window.customMusicURL) {
			stageaud = window.chiptune.load(window.customMusicURL);
			stageaud.volume = 1;
			stageaud.loop = true;
			laststageaud = -999; // Force standard music to reload when we switch away!
		} 
		// ----------------------------------
		else if (laststageaud != cp.stage) {
			//stageaud = window.chiptune.load("data/music/stage" + cp.stage + ".mod");
			stageaud = window.chiptune.load("data/music/" + stageSoundTrackName);
			stageaud.volume = 1;
			stageaud.loop = true;
			laststageaud = cp.stage;
		} else {
			stageaud.currentTime = 0;
			playedbefore = true;
		}
		stageaud.volume = 0.7;
		if ((cp.stage == 3) && (mutemusic) && (mutestart)) {
			mutestart = false;
			mutemusic = false;
			mutedmusic = false;
		}
		if (!mutemusic) {
			if ((!isios) || (playedbefore)) {
				window.chiptune.unpause();
			}
		}
	} catch (e) {}
	stageaudstat = 1;
}
function stopstagetrack() {
	if (stageaudstat == 1) {
		window.chiptune.pause();
		stageaudstat = 2;
	}
}
function resumestagetrack() {
	if (stageaudstat == 2) {
		if (!mutemusic) {
			window.chiptune.unpause();
		}
		stageaudstat = 1;
	}
}
function pausemusic() {
	if (stageaudstat == 1) {
		window.chiptune.pause();
	}
	if (interaudstat == 1) {
		window.chiptune.pause();
	}
}
function resumemusic() {
	if (stageaudstat == 1) {
		window.chiptune.unpause();
	}
	if (interaudstat == 1) {
		window.chiptune.unpause();
	}
}
var canplaysnd = false;
var soundau = null;
var sndb = [];
var sndload = [];
var intersndload = 0;
var enginau = null;
var engvol = null;
var engb = [];
var engload = [];
for (var i = 0; i < 19; i++) {
	engload[i] = false;
}
var engsource = null;
try {
	window.AudioContext = window.AudioContext || window.webkitAudioContext;
	soundau = new AudioContext();
	enginau = new AudioContext();
	engvol = enginau.createGain();
	canplaysnd = true;
} catch (e) {
	canplaysnd = false;
}
function loadsnd(num) {
	if (canplaysnd) {
		sndload[num] = false;
		var request = new XMLHttpRequest();
		request.open("GET", "data/sounds/s" + num + ".mp3", true);
		request.responseType = "arraybuffer";
		request.onload = function () {
			soundau.decodeAudioData(request.response, function (buffer) {
				sndb[num] = buffer;
			}, onError);
			sndload[num] = true;
		};
		request.send();
	}
}

function classicLoadSound(soundName) {
	if (canplaysnd) {
		sndload[soundName] = false;
		var request = new XMLHttpRequest();
		request.open("GET", "data/sounds/" + soundName + ".wav", true);
		request.responseType = "arraybuffer";
		request.onload = function () {
			soundau.decodeAudioData(request.response, function (buffer) {
				sndb[soundName] = buffer;
			}, onError);
			sndload[soundName] = true;
		};
		request.send();
	}
}


function onError() {}
var playedasnd = false;
function playsnd(num, pbr) {
	if ((canplaysnd) && (sndload[num]) && (!mutegame)) {
		var source = soundau.createBufferSource();
		source.buffer = sndb[num];
		source.connect(soundau.destination);
		source.playbackRate.value = pbr;
		source.start();
		playedasnd = true;
	}
}
function loadeng(num) {
	if (canplaysnd) {
		var request = new XMLHttpRequest();
		request.open("GET", "data/sounds/eng" + num + ".wav", true);
		request.responseType = "arraybuffer";
		request.onload = function () {
			enginau.decodeAudioData(request.response, function (buffer) {
				engb[num] = buffer;
			}, onError);
			engload[num] = true;
		};
		request.send();
	}
}

/*function classicLoadEngine(engineName) {
	if (canplaysnd) {
		var request = new XMLHttpRequest();
		if num <= 9 {
			request.open("GET", "data/sounds/0" + engineName + ".wav", true);
		}
		request.responseType = "arraybuffer";
		request.onload = function () {
			enginau.decodeAudioData(request.response, function (buffer) {
				engb[engineName] = buffer;
			}, onError);
			engload[engineName] = true;
		};
		request.send();
	}
}*/
var engstarted = false;
function starteng(engloop) {
	if ((canplaysnd) && (engload[sel[0]]) && (!mutegame) && (!holdcnt)) {
		engsource = enginau.createBufferSource();
		engsource.buffer = engb[sel[0]];
		engsource.connect(engvol);
		engvol.connect(enginau.destination);
		engsource.loop = engloop;
		engsource.start();
		engstarted = true;
	}
}
var gofullscreen = false;
var checkmusic = 0;
var checksnd = 5;
function checknplay() {
	if (!gofullscreen) {
		fullscreen();
		gofullscreen = true;
	}
	if ((interaudstat == 1) && (checkmusic != 2) && (!mutemusic)) {
		//if (interaud.currentTime == 0) {
			//interaud.play();
		//}
		checkmusic = 2;
	}
	if ((stageaudstat == 1) && (checkmusic != 1) && (!mutemusic)) {
		//if (stageaud.currentTime == 0) {
			//stageaud.play();
		//}
		checkmusic = 1;
	}
	if ((checksnd) && (playedasnd) && (gameState == 7) && (canplaysnd) && (sndload[25]) && (!mutegame)) {
		//if (soundau.currentTime == 0) {
			playsnd(25, 1);
			checksnd = 1;
		//}
		checksnd--;
	}
}
var bfgscrape = 0;
function grndscrapesnd(typ, sx, sy, sz) {
	if (bfgscrape == 0) {
		var smag = Math.sqrt((sx * sx) + (sy * sy) + (sz * sz));
		if (smag > 5) {
			var scpr = (0.5 + (((smag - 5) / 20) * 0.5));
			if (scpr > 1) {
				scpr = 1;
			}
			var sdt = 0;
			if (typ == 2) {
				sdt += 2;
			}
			if (Math.random() > Math.random()) {
				playsnd((23 + sdt), scpr);
			} else {
				playsnd((24 + sdt), scpr);
			}
			bfgscrape = 5;
		}
	}
}
var bfscrape = 0;
var lscrape = -1;
function scrapesnd(sx, sy, sz) {
	if (bfscrape == 0) {
		if (Math.sqrt((sx * sx) + (sy * sy) + (sz * sz)) > 5) {
			var srp = Math.floor(Math.random() * 3);
			if (srp == 4) {
				srp = 0;
			}
			while (srp == lscrape) {
				srp = Math.floor(Math.random() * 3);
				if (srp == 4) {
					srp = 0;
				}
			}
			playsnd((srp + 20), 1);
			bfscrape = 5;
		}
	}
}
var bfbump = [0, 0];
var onbsnd = false;
function bumpsnd(bi, bmag, typ) {
	if ((bfbump[bi] == 0) && (bmag > 10)) {
		var bmpr = (((bmag - 10) / 20) * 0.3);
		if (bmpr > 0.3) {
			bmpr = 0.3;
		}
		if (typ == 2) {
			bmpr += 0.2;
		} else {
			bmpr += 0.4;
		}
		bmpr += (0.2 * Math.random());
		if (onbsnd) {
			playsnd(18, bmpr);
			onbsnd = false;
		} else {
			playsnd(19, bmpr);
			onbsnd = true;
		}
		bfbump[bi] = 4;
	}
}
var bfcrash = [0, 0, 0, 0];
var lcrlow = -1;
var lcrmed = -1;
var lcrhig = -1;
function crashsnd(cmag, sign) {
	if (sign == 0) {
		if ((bfcrash[0] == 0) && (Math.abs(cmag) > 2.5) && (Math.abs(cmag) < 10)) {
			var crp = Math.floor(Math.random() * 3);
			if (crp == 4) {
				crp = 0;
			}
			while (crp == lcrlow) {
				crp = Math.floor(Math.random() * 3);
				if (crp == 4) {
					crp = 0;
				}
			}
			playsnd((crp + 14), 1);
			lcrlow = crp;
			bfcrash[0] = 3;
		}
		if ((bfcrash[1] == 0) && (Math.abs(cmag) >= 10) && (Math.abs(cmag) < 17)) {
			var crp = Math.floor(Math.random() * 3);
			if (crp == 4) {
				crp = 0;
			}
			while (crp == lcrmed) {
				crp = Math.floor(Math.random() * 3);
				if (crp == 4) {
					crp = 0;
				}
			}
			playsnd((crp + 11), 1);
			lcrmed = crp;
			bfcrash[1] = 3;
		}
		if ((bfcrash[2] == 0) && (Math.abs(cmag) >= 17)) {
			var crp = Math.floor(Math.random() * 3);
			if (crp == 4) {
				crp = 0;
			}
			while (crp == lcrhig) {
				crp = Math.floor(Math.random() * 3);
				if (crp == 4) {
					crp = 0;
				}
			}
			playsnd((crp + 8), 1);
			lcrhig = crp;
			bfcrash[2] = 3;
		}
	}
	if (bfcrash[3] == 0) {
		if (sign == -1) {
			if ((Math.abs(cmag) >= 2.5) && (Math.abs(cmag) < 10)) {
				playsnd(15, 1);
			}
			if ((Math.abs(cmag) >= 10) && (Math.abs(cmag) < 17)) {
				playsnd(12, 1);
			}
			if (Math.abs(cmag) >= 17) {
				playsnd(10, 1);
			}
			bfcrash[3] = 3;
		}
		if (sign == 1) {
			playsnd(17, 1);
			bfcrash[3] = 4;
		}
	}
}
var bfskid = 0;
var sklast = [0, 1];
var dsklast = [0, 1];
function skidsnd(typ, ontsk, gmag) {
	if (bfskid == 0) {
		if (gmag > 10) {
			var spbr = (((gmag - 10) * 0.0363) + 0.8);
			if (spbr < 0.8) {
				spbr = 0.8;
			}
			if (spbr > 1.2) {
				spbr = 1.2;
			}
			if ((ontsk) && (typ == 1) && (Math.random() > Math.random())) {
				typ = 0;
			}
			if (typ == 0) {
				var skp = Math.floor(Math.random() * 4);
				if (skp == 4) {
					skp = 0;
				}
				while (skp == sklast[0] || skp == sklast[1]) {
					skp = Math.floor(Math.random() * 4);
					if (skp == 4) {
						skp = 0;
					}
				}
				playsnd(skp, spbr);
				sklast[1] = sklast[0];
				sklast[0] = skp;
			} else {
				var skp = Math.floor(Math.random() * 4);
				if (skp == 4) {
					skp = 0;
				}
				while (skp == dsklast[0] || skp == dsklast[1]) {
					skp = Math.floor(Math.random() * 4);
					if (skp == 4) {
						skp = 0;
					}
				}
				playsnd((skp + 4), spbr);
				dsklast[1] = dsklast[0];
				dsklast[0] = skp;
			}
			bfskid = (Math.floor(Math.random() * 20));
			if (bfskid < 5) {
				bfskid = 5;
			}
		}
	}
}
var flexr = 2;
var flexm = 0.2;
var revfase = 0, revat = 0, revto = 0, revup = 0, revdn = 0, revfr = 0, revout = 0;
var doublerev = 0;
var reqvol = 1;
var reqpbr = 1;
var ringr = 10;
function enginsnd() {
	if (engstarted) {
		var atmax = false;
		var pedl = false;
		if (((u[0].up) && (speed[0] > 0)) || ((u[0].down) && (speed[0] < 0))) {
			pedl = true;
		}
		if ((anyCornerGrounded[0]) && (!capsized[0])) {
			if (carIsGrounded[0]) {
				var flexd = (((skidState[0] == 1) && (u[0].handb)) || (Math.abs(cornerVelZ[0][0] - ((cornerVelZ[0][1] + cornerVelZ[0][0] + cornerVelZ[0][2] + cornerVelZ[0][3]) / 4)) > 0.1) || (Math.abs(cornerVelX[0][0] - ((cornerVelX[0][1] + cornerVelX[0][0] + cornerVelX[0][2] + cornerVelX[0][3]) / 4)) > 0.1));
				if (!flexd) {
					if (pedl) {
						if ((Math.abs(speed[0]) > 0) && (Math.abs(speed[0]) <= carDefinition.swits[sel[0]][0])) {
							var amp = (Math.abs(speed[0]) / carDefinition.swits[sel[0]][0]);
							amp *= amp;
							reqvol = (1 + amp);
							reqpbr = (1 + amp);
						}
						if ((Math.abs(speed[0]) > carDefinition.swits[sel[0]][0]) && (Math.abs(speed[0]) <= carDefinition.swits[sel[0]][1])) {
							var amp = ((Math.abs(speed[0]) - carDefinition.swits[sel[0]][0]) / (carDefinition.swits[sel[0]][1] - carDefinition.swits[sel[0]][0]));
							amp *= amp;
							reqvol = (1 + amp);
							if (speed < 0) {
								amp *= 1.5;
							}
							reqpbr = (1.2 + amp);
							if (reqpbr > 2.1) {
								reqpbr = 2.1;
							}
						}
						if ((Math.abs(speed[0]) > carDefinition.swits[sel[0]][1]) && (Math.abs(speed[0]) <= carDefinition.swits[sel[0]][2])) {
							var amp = ((Math.abs(speed[0]) - carDefinition.swits[sel[0]][1]) / (carDefinition.swits[sel[0]][2] - carDefinition.swits[sel[0]][1]));
							amp *= amp;
							reqvol = (1 + amp);
							reqpbr = (1.6 + amp);
							if (reqpbr > 2.2) {
								reqpbr = 2.2;
								atmax = true;
							}
						}
					} else {
						var amp = (Math.abs(speed[0]) / carDefinition.swits[sel[0]][2]);
						reqvol = (1 + (amp * 0.5));
						reqpbr = (1 + amp);
					}
					if (flexr != (1 + (1.1 * carDefinition.engrev[sel[0]]))) {
						flexr = (1 + (1.1 * carDefinition.engrev[sel[0]]));
						flexm = (0.02 + (0.16 * Math.random()));
					}
				} else {
					reqvol = flexr;
					if (reqvol > 2) {
						reqvol = 2;
					}
					reqpbr = flexr;
					flexr -= flexm;
					if (flexr < (1 + (0.5 * carDefinition.engrev[sel[0]]))) {
						flexr = (1 + (1.1 * carDefinition.engrev[sel[0]]));
						flexm = (0.02 + (0.16 * Math.random()));
					}
				}
				if (revfase != 0) {
					if (revout == 0) {
						revfase = 0;
					} else {
						revout--;
					}
				}
			}
		} else {
			if (revfase == 0) {
				revout = 20;
				revat = reqpbr;
				revto = (revat + 0.3 + (0.2 * Math.random()));
				if (revto < 2) {
					revto = 2;
				}
				revup = (0.1 + (0.3 * Math.random()));
				revdn = (0.1 + (0.2 * Math.random()));
				revfr = Math.floor(5 + (5 * Math.random()));
				revfase = 1;
				if (Math.random() > Math.random()) {
					doublerev = (revto * (0.8 + (0.15 * Math.random())));
				} else {
					doublerev = 0;
				}
			}
			if (revfase == 1) {
				revat += revup;
				reqvol = revat;
				if (reqvol > 2) {
					reqvol = 2;
				}
				reqpbr = revat;
				if (revat > revto) {
					revfase = 2;
				}
			}
			if (revfase == 2) {
				revfr--;
				if (revfr == 0) {
					revfase = 3;
				}
			}
			if (revfase == 3) {
				revat -= revdn;
				if (revat < doublerev) {
					revat = revto;
					doublerev = 0;
				}
				if (revat < 0.5) {
					revat = 0.5;
					revfase = 4;
				}
				reqvol = revat;
				if (reqvol > 2) {
					reqvol = 2;
				}
				reqpbr = revat;
				if (reqpbr < 1.4) {
					reqpbr = 1.4;
				}
			}
			if ((revfase == 4) && (carIsGrounded[0])) {
				if (pedl) {
					reqpbr += 0.1;
				} else {
					reqpbr -= 0.2;
				}
				if (reqpbr > 2) {
					reqpbr = 2;
				}
				if (reqpbr < 1.4) {
					reqpbr = 1.4;
				}
				reqvol = (((reqpbr - 1.4) * 2.5) + 0.5);
				if (reqvol > 2) {
					reqvol = 2;
				}
			}
		}
		if (holdcnt == 0) {
			engvol.gain.value += ((((reqvol - 1) * 0.75) + 1 - engvol.gain.value) / 10);
		} else {
			if (engvol.gain.value > 0.3) {
				engvol.gain.value -= 0.01;
			}
		}
		if (atmax) {
			if (ringr == 0) {
				reqpbr *= 1.06;
				ringr = Math.floor(Math.random() * 50);
			} else {
				ringr--;
			}
		}
		var abo = (reqpbr - 1);
		if (abo < 0) {
			abo = 0;
		}
		engsource.playbackRate.value = (1 + (abo * carDefinition.engrev[sel[0]]));
	} else {
		starteng(true);
	}
	if (bfskid != 0) {
		bfskid--;
	}
	for (var i = 0; i < 4; i++) {
		if (bfcrash[i] != 0) {
			bfcrash[i]--;
		}
	}
	for (var i = 0; i < 2; i++) {
		if (bfbump[i] != 0) {
			bfbump[i]--;
		}
	}
	if (bfscrape != 0) {
		bfscrape--;
	}
	if (bfgscrape != 0) {
		bfgscrape--;
	}
}
function fullscreen() {
	if (isphone) {
		if ((window.innerWidth != screen.width) || (window.innerHeight != screen.height)) {
			if (document.body.requestFullScreen) {
				document.body.requestFullScreen();
			} else {
				if (document.body.webkitRequestFullScreen) {
					document.body.webkitRequestFullScreen();
				} else {
					if (document.body.mozRequestFullScreen) {
						document.body.mozRequestFullScreen();
					} else {
						if (document.body.msRequestFullscreen) {
							document.body.msRequestFullscreen();
						}
					}
				}
			}
		}
	}
}
function gotGamepads() {
	if (gpat) {
		gotgamepad = false;
		try {
			if (supportsGamepads()) {
				var gp = navigator.getGamepads();
				for (var i = 0; i < gp.length; i++) {
					if (gp[i] != null) {
						gotgamepad = true;
					}
				}
			}
		} catch (e) {}
		gpat--;
	}
}
function supportsGamepads() {
	return !!(navigator.getGamepads);
}
var onhip = 0;
var noten = 0;
var playedforeplay = false;
function pausedgame() {
	if (engstarted) {
		engsource.loop = false;
		engstarted = false;
	}
	rd.clearRect(0, 0, canw, canh);
	var r = Math.floor(128 - (128 * snap[0]));
	if (r > 255) {
		r = 255;
	}
	if (r < 0) {
		r = 0;
	}
	var g = Math.floor(128 - (128 * snap[1]));
	if (g > 255) {
		g = 255;
	}
	if (g < 0) {
		g = 0;
	}
	var b = Math.floor(128 - (128 * snap[2]));
	if (b > 255) {
		b = 255;
	}
	if (b < 0) {
		b = 0;
	}
	var hsl = rgbToHsl(r, g, b);
	var rgb = hslToRgb(hsl[0], 0.3, 0.2);
	rd.fillStyle = "rgb(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ")";
	rd.globalAlpha = 0.7;
	rd.fillRect(0, 0, canw, canh);
	rgb = hslToRgb(hsl[0], 1, 0.5);
	rd.globalAlpha = 0.5;
	drawcoolrect((640 * mw), (95 * mh), 400, 400, "#0093F0", "#00F088", "rgb(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ")", 1);
	rd.globalAlpha = 1;
	if (onbreplay == 1) {
		rewindreplay();
	}
	var bton = [];
	bton[0] = ["#019DFF", "#01EAFF", "#004A78", "#016D77"];
	bton[1] = ["#01DEFF", "#49FFE3", "#016877", "#017765"];
	var on = 0;
	if (onhip == 0) {
		on = 1;
	}
	if ((drawbutton(1, (640 * mw), ((95 * mh) + (35 * avm)), 350, 60, bton[on][0], bton[on][1], bton[on][2], bton[on][3], 0, "Resume Game ", 20, 0.8, btimg[1], 0.8, on)) || (escape)) {
		escape = false;
		noten = 0;
		if (!playedforeplay) {
			resumestagetrack();
		} else {
			playedforeplay = false;
		}
		gameplayStart();
		gameState = 7;
		
	}
	on = 0;
	if (onhip == 1) {
		on = 1;
	}
	if (drawbutton(2, (640 * mw), ((95 * mh) + (125 * avm)), 350, 60, bton[on][0], bton[on][1], bton[on][2], bton[on][3], 1, "Instant Replay", 20, 0.8, null, 0, on)) {
		if (nrec >= 430) {
			onbreplay = 2;
			resumestagetrack();
			playedforeplay = true;
			noten = 0;
		} else {
			noten = 30;
		}
	}
	on = 0;
	if (onhip == 2) {
		on = 1;
	}
	if (drawbutton(3, (640 * mw), ((95 * mh) + (215 * avm)), 380, 60, bton[on][0], bton[on][1], bton[on][2], bton[on][3], 1, "Game Instructions", 20, 0.8, null, 0, on)) {
		noten = 0;
		if (playedforeplay) {
			stopstagetrack();
			playedforeplay = false;
		}
		instmain = false;
		ifase = 0;
		dudo = 250;
		gameState = 5;
	}
	on = 0;
	if (onhip == 3) {
		on = 1;
	}
	if (drawbutton(4, (640 * mw), ((95 * mh) + (305 * avm)), 250, 60, bton[on][0], bton[on][1], bton[on][2], bton[on][3], 1, "Quit Game", 20, 0.8, null, 0, on)) {
		for (var c = 0; c < ncars; c++) {
			fixcar(c);
		}
		noten = 0;
		if (playedforeplay) {
			stopstagetrack();
			playedforeplay = false;
		}
		showQuitgameAd();
	}
	if (u[0].up) {
		onhip--;
		if (onhip == -1) {
			onhip = 3;
		}
		u[0].up = false;
	}
	if (u[0].down) {
		onhip++;
		if (onhip == 4) {
			onhip = 0;
		}
		u[0].down = false;
	}
	if (noten) {
		if (aflk) {
			rgb = hslToRgb(hsl[0], 1, 0.7);
			aflk = false;
		} else {
			rgb = hslToRgb(hsl[0], 1, 0.6);
			aflk = true;
		}
		drawcs(600, "Not enough gameplay was recorded yet!", rgb[0], rgb[1], rgb[2], 0);
		noten--;
	}
	if (onbreplay) {
		rd.globalAlpha = 0.6;
		rd.fillStyle = "#000000";
		rd.fillRect(0, 0, canw, canh);
		rd.globalAlpha = 1;
		onbreplay--;
	}
	if (enter == 1) {
		if (onhip == 0) {
			if (!playedforeplay) {
				resumestagetrack();
			} else {
				playedforeplay = false;
			}
			gameplayStart();
			gameState = 7;
			
			noten = 0;
		}
		if (onhip == 1) {
			if (nrec >= 430) {
				onbreplay = 2;
				resumestagetrack();
				playedforeplay = true;
				noten = 0;
			} else {
				noten = 30;
			}
		}
		if (onhip == 2) {
			noten = 0;
			if (playedforeplay) {
				stopstagetrack();
				playedforeplay = false;
			}
			instmain = false;
			ifase = 0;
			dudo = 250;
			gameState = 5;
		}
		if (onhip == 3) {
			for (var c = 0; c < ncars; c++) {
				fixcar(c);
			}
			noten = 0;
			if (playedforeplay) {
				stopstagetrack();
				playedforeplay = false;
			}
			showQuitgameAd();
		}
		enter = 2;
	}
	if (!flwg) {
		flw -= 0.03;
		if (flw < 0.5) {
			flw = 0.5;
			flwg = true;
		}
	} else {
		flw += 0.03;
		if (flw > 2) {
			flw = 2;
			flwg = false;
		}
	}
	if (!flhg) {
		flh -= 0.5;
		if (flh < 0.1) {
			flh = 0.1;
			flhg = true;
		}
	} else {
		flh += 0.5;
		if (flh > 2) {
			flh = 2;
			flhg = false;
		}
	}
}
function afterquitgamead() {
	fredo = 0;
	onskip = false;
	gameState = 1;
}
var fredo = 0;
var onskip = true;
var canreset = false;
var cnf = 0;
var cnl = 0;
var relit = "RE-LIT";
function drawmain() {
	rd.fillStyle = "#000000";
	rd.fillRect(0, 0, canw, canh);
	if (fredo == 0) {
		playMainMenuMusic();
		cnf = 0;
	}
	var lefy = ((canw - (1280 * mh)) / 2);
	var rigy = (lefy + (1280 * mh));
	rd.drawImage(mainbg, lefy, 0, (1280 * mh), canh);
	var ixs = (lefy + (270 * mh)),
	iys = (39 * mh);
	var rxs = (lefy + (520 * mh)),
	rys = (43 * mh);
	var fm = mh;
	var mrg = 1;
	if (lefy < 0) {
		lefy = 0;
		rigy = canw;
		fm = avm;
		mrg = (1 - (0.9752 * ((1 - (mw / mh)) / 0.4375)));
	}
	var ixe = (lefy + (40 * fm)),
	iye = (186 * fm);
	var rxe = (rigy - (520 * fm)),
	rye = (102 * fm);
	var ixf = (((ixs * (25 - cnf)) + (ixe * cnf)) / 25);
	var iyf = (((iys * (25 - cnf)) + (iye * cnf)) / 25);
	var rxf = (((rxs * (25 - cnf)) + (rxe * cnf)) / 25);
	var ryf = (((rys * (25 - cnf)) + (rye * cnf)) / 25);
	if (cnf != 0) {
		rd.globalAlpha = (0.2 + ((cnf / 25) * 0.8));
		rd.drawImage(insano[0], ixf, iyf, (274 * mh), (341 * mh));
		rd.drawImage(rider, rxf, ryf, (386 * mh), (191 * mh));
		rd.globalAlpha = 1;
	}
	if (cnf == 25) {
		rd.drawImage(logo, (lefy + (282 * fm * mrg)), (canh - (464 * fm)), (905 * fm), (258 * fm));
		rd.letterSpacing = "1px";
		rd.font = "" + (24 * (mh + mw)) + "px adventure";
		rd.textAlign = "left";
		rd.textBaseline = "middle";
		var grd = rd.createLinearGradient((lefy + (282 * fm * mrg) + (760 * fm)), (canh - (464 * fm) + (150 * fm)), (lefy + (282 * fm * mrg) + (760 * fm) + rd.measureText(relit).width), (canh - (464 * fm) + (150 * fm)));
		grd.addColorStop(0, "#FF5B01");
		grd.addColorStop(1, "#FF9601");
		rd.fillStyle = grd;
		rd.fillText(relit, (lefy + (282 * fm * mrg) + (760 * fm)), (canh - (464 * fm) + (150 * fm)));
		if (cnl == 0) {
			if (relit == "RE-LI T") {
				relit = "RE-LIT";
			}
			if (relit == "RE-LIt") {
				relit = "RE-LI T";
			}
			if (relit == "RE-Lit") {
				relit = "RE-LIt";
			}
			if (relit == "RE-lit") {
				relit = "RE-Lit";
			}
			if (relit == "Re-lit") {
				relit = "RE-lit";
			}
			if (relit == "re-lit") {
				relit = "Re-lit";
			}
			if (relit == "re-liT") {
				relit = "re-lit";
			}
			if (relit == "re-lIT") {
				relit = "re-liT";
			}
			if (relit == "re-LIT") {
				relit = "re-lIT";
			}
			if (relit == "rE-LIT") {
				relit = "re-LIT";
			}
			if (relit == "RE-LIT") {
				relit = "rE-LIT";
			}
			cnl = 1;
		} else {
			cnl--;
		}
	}
	if (!onskip) {
		if (drawbutton(1, (rigy - (230 * avm)), ((720 * mh) - (200 * avm)), 400, 60, "#FF1301", "#FF8A01", "#780800", "#784100", 1, "Game Instructions", 19, 0.9, null, 0, false)) {
			pauseMainMenuMusic();
			instmain = true;
			ifase = 0;
			dudo = 250;
			gameState = 5;
		}
		if (drawbutton(3, (rigy - (150 * avm)), ((720 * mh) - (100 * avm)), 200, 70, "#FF1301", "#FF8A01", "#780800", "#784100", 0, "PLAY ", 25, 0.9, btimg[1], 0.9, true)) {
			fredo = 29;
			cnf = 25;
		}
		if (fredo < 29) {
			if (enter == 1) {
				fredo = 29;
				enter = 2;
			}
		}
		if (canreset) {
			if (drawbutton(4, (rigy - (450 * avm)), ((720 * mh) - (90 * avm)), 280, 60, "#FF1301", "#FF8A01", "#780800", "#784100", 1, "Reset Game", 22, 0.9, null, 0, 0, false)) {
				dudo = 250;
				gameState = 13;
			}
		}
		musictog();
	}
	if (!onskip) {
		if (fredo != 15) {
			fredo++;
		} else {
			if (cnf != 25) {
				cnf++;
			}
		}
	} else {
		cnf = 25;
		fredo++;
		if (fredo == 15) {
			fredo = 29;
		}
	}
	if (fredo >= 30) {
		rd.globalAlpha = ((fredo - 50) / 10);
		rd.fillStyle = "#000000";
		rd.fillRect(0, 0, canw, canh);
		rd.globalAlpha = 1;
		if (fredo == 40) {
			gotGamepads();
			flyout = 1;
			carms = 0;
			carmy = 100;
			snap = [0, -0.05, 0.6];
			var fogc = [0, 0, 0];
			var lvx = 0,
			lvy = 0.866,
			lvz = -0.5;
			var fogdist = 10700;
			setworld(snap, fogc, lvx, lvy, lvz, fogdist);
			gameState = 2;
			
		}
	}
	if (!flwg) {
		flw -= 0.03;
		if (flw < 0.5) {
			flw = 0.5;
			flwg = true;
		}
	} else {
		flw += 0.03;
		if (flw > 2) {
			flw = 2;
			flwg = false;
		}
	}
	if (!flhg) {
		flh -= 0.5;
		if (flh < 0.1) {
			flh = 0.1;
			flhg = true;
		}
	} else {
		flh += 0.5;
		if (flh > 2) {
			flh = 2;
			flhg = false;
		}
	}
}
var instmain = false;
var ifase = 0;
var ondud = 0;
var dudo = 0;
function gameinstructions() {
	rd.fillStyle = "#000000";
	rd.fillRect(0, 0, canw, canh);
	if (instmain) {
		var lefy = ((canw - (1280 * mh)) / 2);
		rd.drawImage(mainbg, lefy, 0, (1280 * mh), canh);
	} else {
		rd.clearRect(0, 0, canw, canh);
		var r = Math.floor(128 - (128 * snap[0]));
		if (r > 255) {
			r = 255;
		}
		if (r < 0) {
			r = 0;
		}
		var g = Math.floor(128 - (128 * snap[1]));
		if (g > 255) {
			g = 255;
		}
		if (g < 0) {
			g = 0;
		}
		var b = Math.floor(128 - (128 * snap[2]));
		if (b > 255) {
			b = 255;
		}
		if (b < 0) {
			b = 0;
		}
		var hsl = rgbToHsl(r, g, b);
		var rgb = hslToRgb(hsl[0], 0.3, 0.2);
		rd.fillStyle = "rgb(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ")";
		rd.globalAlpha = 0.7;
		rd.fillRect(0, 0, canw, canh);
		rd.globalAlpha = 1;
	}
	var fm = mw;
	if ((mw / mh) > 1.2) {
		fm *= (1.2 / (mw / mh));
	}
	if (aflk) {
		aflk = false;
	} else {
		aflk = true;
	}
	if (dudo > 0) {
		if (aflk) {
			ondud = Math.floor(Math.random() * 6);
			if (ondud == 6) {
				ondud = 5;
			}
		}
		dudo--;
	} else {
		ondud = 2;
	}
	rd.drawImage(insano[ondud], (10 * fm), (260 * mh), (274 * fm * 0.7), (341 * fm * 0.7));
	var topo = ((260 * mh) - (200 * fm));
	rd.fillStyle = "#FFFFFF";
	rd.globalAlpha = 0.7;
	floatytalk((200 * fm), topo, (1060 * fm), (570 * fm), (20 * fm));
	rd.globalAlpha = 1;
	if (ifase == 0) {
		rd.letterSpacing = "1px";
		rd.font = "" + (30 * fm) + "px adventure";
		rd.textBaseline = "middle";
		rd.textAlign = "left";
		rd.fillStyle = "#002748";
		rd.fillText("Welcome to  Need for Madness !", ((200 * fm) + (20 * fm)), (topo + (30 * fm)));
		rd.letterSpacing = "0px";
		rd.font = "" + (30 * fm) + "px verd";
		rd.fillText("In this game there are two ways to complete a stage.", ((200 * fm) + (20 * fm)), (topo + (76 * fm)));
		rd.fillText("One is by racing and finishing in first place, the other is by", ((200 * fm) + (20 * fm)), (topo + (116 * fm)));
		rd.fillText("wasting and crashing all the other cars in the stage!", ((200 * fm) + (20 * fm)), (topo + (156 * fm)));
		rd.letterSpacing = "1px";
		rd.font = "" + (40 * fm) + "px adventure";
		rd.fillText("Racing", ((200 * fm) + (80 * fm)), (topo + (220 * fm)));
		rd.fillText("Wasting", ((200 * fm) + (130 * fm) + (485 * fm)), (topo + (220 * fm)));
		rd.font = "" + (35 * fm) + "px adventure";
		rd.fillText("OR", ((200 * fm) + (511 * fm)), (topo + (340 * fm)));
		rd.drawImage(inst[0], ((200 * fm) + (20 * fm)), (topo + (190 * fm)), (485 * fm), (265 * fm));
		rd.drawImage(inst[1], ((200 * fm) + (70 * fm) + (485 * fm)), (topo + (249 * fm)), (485 * fm), (206 * fm));
	}
	if (ifase == 1) {
		rd.letterSpacing = "0px";
		rd.font = "" + (30 * fm) + "px verd";
		rd.textBaseline = "middle";
		rd.textAlign = "left";
		rd.fillStyle = "#002748";
		rd.fillText("Whether you are racing or wasting, you will need to", ((200 * fm) + (20 * fm)), (topo + (56 * fm)));
		rd.fillText("power up your car.", ((200 * fm) + (20 * fm)), (topo + (96 * fm)));
		rd.fillText("The more powered your car is, the stronger and faster", ((200 * fm) + (20 * fm)), (topo + (136 * fm)));
		rd.fillText("it becomes! Which is helpful when racing or wasting.", ((200 * fm) + (20 * fm)), (topo + (176 * fm)));
		rd.fillText("To power up your car (and keep it powered up) you will need to", ((200 * fm) + (20 * fm)), (topo + (256 * fm)));
		rd.fillText("perform stunts!", ((200 * fm) + (20 * fm)), (topo + (296 * fm)));
		rd.font = "" + (50 * fm) + "px verd";
		rd.fillText("=", (770 * fm), (topo + (310 * fm) + (55 * avm)));
		rd.drawImage(inst[4], ((200 * fm) + (90 * fm)), (topo + (300 * fm)), (464 * fm), (150 * fm));
		rd.letterSpacing = "1px";
		rd.font = "" + (11 * (mh + mw)) + "px adventure";
		rd.textAlign = "right";
		rd.fillStyle = "#000000";
		rd.fillText("Power", ((945 * fm) - (15 * avm)), (topo + (310 * fm) + (55 * avm)));
		var r = 128;
		var g = (190 + (70 * 0.37));
		var b = 255;
		drawbar((945 * fm), (topo + (310 * fm) + (42 * avm)), "#00B0DC", "#005C96", "rgb(" + r + "," + g + "," + b + ")", (70 / 98));
	}
	if (ifase == 2) {
		rd.letterSpacing = "0px";
		rd.font = "" + (30 * fm) + "px verd";
		rd.textBaseline = "middle";
		rd.textAlign = "left";
		rd.fillStyle = "#002748";
		rd.fillText("When wasting cars, to help you find the other cars in the stage,", ((200 * fm) + (20 * fm)), (topo + (36 * fm)));
		rd.fillText("press the 'Arrow Target' button to toggle the guidance arrow", ((200 * fm) + (20 * fm)), (topo + (76 * fm)));
		rd.fillText("from pointing to the track to pointing to the cars.", ((200 * fm) + (20 * fm)), (topo + (116 * fm)));
		rd.fillText("When your car is damaged, you can fix it (and reset its 'Damage')", ((200 * fm) + (20 * fm)), (topo + (156 * fm)));
		rd.fillText("by jumping through the electrified hoop.", ((200 * fm) + (20 * fm)), (topo + (196 * fm)));
		rd.drawImage(inst[2], ((200 * fm) + (150 * fm)), (topo + (233 * fm)), (402 * fm), (231 * fm));
		rd.drawImage(inst[3], ((200 * fm) + (600 * fm)), (topo + (180 * fm)), (376 * fm), (284 * fm));
	}
	if (ifase == 3) {
		rd.letterSpacing = "0px";
		rd.font = "" + (30 * fm) + "px verd";
		rd.textBaseline = "middle";
		rd.textAlign = "left";
		rd.fillStyle = "#002748";
		if (!isphone) {
			rd.fillText("Drive your car using the keyboard arrows and also use the", ((200 * fm) + (20 * fm)), (topo + (36 * fm)));
			rd.fillText("keyboard arrows when your car is in the air to perform stunts.", ((200 * fm) + (20 * fm)), (topo + (76 * fm)));
			rd.fillText("Press Spacebar for Handbrakes to drift while turning and make", ((200 * fm) + (20 * fm)), (topo + (116 * fm)));
			rd.fillText("quick 180 turns.", ((200 * fm) + (20 * fm)), (topo + (156 * fm)));
			rd.drawImage(inst[6], ((200 * fm) + (200 * fm)), (topo + (220 * fm)), (345 * fm), (77 * fm));
			rd.drawImage(inst[5], ((200 * fm) + (670 * fm)), (topo + (170 * fm)), (220 * fm), (155 * fm));
			rd.drawImage(inst[7], ((200 * fm) + (50 * fm)), (topo + (380 * fm)), (95 * fm), (65 * fm));
			rd.fillText("(Gamepad & Joystick control is also possible.)", ((200 * fm) + (167 * fm)), (topo + (420 * fm)));
		} else {
			rd.fillText("Drive your car using the arrow buttons on the screen.", ((200 * fm) + (20 * fm)), (topo + (36 * fm)));
			rd.fillText("Also use them when your car is in the air to perform stunts.", ((200 * fm) + (20 * fm)), (topo + (76 * fm)));
			rd.drawImage(contimg[0], ((200 * fm) + (150 * fm)), (topo + (110 * fm)), (128 * fm), (128 * fm));
			rd.drawImage(contimg[1], ((200 * fm) + (300 * fm)), (topo + (110 * fm)), (128 * fm), (128 * fm));
			rd.drawImage(contimg[3], ((200 * fm) + (550 * fm)), (topo + (110 * fm)), (128 * fm), (128 * fm));
			rd.drawImage(contimg[2], ((200 * fm) + (700 * fm)), (topo + (110 * fm)), (128 * fm), (128 * fm));
			rd.fillText("Press the Handbrake button while turning to drift and make", ((200 * fm) + (20 * fm)), (topo + (290 * fm)));
			rd.fillText("quick 180 turns.", ((200 * fm) + (20 * fm)), (topo + (330 * fm)));
			rd.drawImage(contimg[4], ((200 * fm) + (330 * fm)), (topo + (330 * fm)), (154 * fm), (111 * fm));
		}
	}
	if (ifase == 4) {
		rd.letterSpacing = "0px";
		rd.font = "" + (30 * fm) + "px verd";
		rd.textBaseline = "middle";
		rd.textAlign = "left";
		rd.fillStyle = "#002748";
		rd.fillText("And finally my name is Coach Insano, and I am here to help you", ((200 * fm) + (20 * fm)), (topo + (36 * fm)));
		rd.fillText("and guide you to become the greatest Need for Madness driver", ((200 * fm) + (20 * fm)), (topo + (76 * fm)));
		rd.fillText("you can be!", ((200 * fm) + (20 * fm)), (topo + (116 * fm)));
		rd.fillText("I will also offer you hints and tips on the ideal strategy to", ((200 * fm) + (20 * fm)), (topo + (156 * fm)));
		rd.fillText("complete each stage. Good luck!", ((200 * fm) + (20 * fm)), (topo + (196 * fm)));
		if (!isphone) {
			if (drawbutton(1, ((240 * fm) + (285 * avm)), (topo + (250 * fm)), 570, 60, "#0075D8", "#299DFF", "#003F74", "#006AC4", 1, "Additional Keyboard Controls", 18, 0.9, null, 0, false)) {
				dudo = 250;
				ifase++;
			}
			if (drawbutton(2, ((240 * fm) + (140 * avm)), (topo + (350 * fm)), 280, 60, "#0075D8", "#299DFF", "#003F74", "#006AC4", 1, "Music Credits", 18, 0.9, null, 0, false)) {
				dudo = 250;
				ifase += 2;
			}
		} else {
			if (drawbutton(2, ((240 * fm) + (140 * avm)), (topo + (300 * fm)), 280, 60, "#0075D8", "#299DFF", "#003F74", "#006AC4", 1, "Music Credits", 18, 0.9, null, 0, false)) {
				dudo = 250;
				ifase += 2;
			}
		}
	}
	if (ifase == 5) {
		rd.letterSpacing = "0px";
		rd.font = "" + (30 * fm) + "px verd";
		rd.textBaseline = "middle";
		rd.textAlign = "left";
		rd.fillStyle = "#002748";
		rd.fillText("Additional Keyboard Controls", ((200 * fm) + (20 * fm)), (topo + (36 * fm)));
		rd.fillText("[X] & [Z] to look back while driving.", ((200 * fm) + (20 * fm)), (topo + (116 * fm)));
		rd.fillText("[Q] to toggle the guidance arrow by Keyboard.", ((200 * fm) + (20 * fm)), (topo + (156 * fm)));
		rd.fillText("[W], [A], [S] & [D] can also be used instead of Keyboard arrows.", ((200 * fm) + (20 * fm)), (topo + (196 * fm)));
		rd.fillText("[V] for cinematic camera views while driving.", ((200 * fm) + (20 * fm)), (topo + (236 * fm)));
		rd.fillText("[M] to mute music.", ((200 * fm) + (20 * fm)), (topo + (276 * fm)));
		rd.fillText("[N] to mute sound effects.", ((200 * fm) + (20 * fm)), (topo + (316 * fm)));
		rd.fillText("[Enter] & [Esc] to navigate and pause game.", ((200 * fm) + (20 * fm)), (topo + (356 * fm)));
		if (enter == 1) {
			ifase = 4;
			dudo = 250;
			enter = 2;
		}
	}
	if (ifase == 6) { //music credits
		rd.letterSpacing = "0px";
		rd.font = "" + (30 * fm) + "px verd";
		rd.textBaseline = "middle";
		rd.textAlign = "left";
		rd.fillStyle = "#002748";
		rd.fillText("Music Credits", ((200 * fm) + (20 * fm)), (topo + (36 * fm)));
		rd.fillText("All music (so far) is obtained through", ((200 * fm) + (20 * fm)), (topo + (76 * fm)));
		rd.fillText("modarcive.org just like the old days...", ((200 * fm) + (20 * fm)), (topo + (116 * fm)));
		rd.fillText(" ", ((200 * fm) + (20 * fm)), (topo + (156 * fm)));
		rd.fillText(" ", ((200 * fm) + (20 * fm)), (topo + (196 * fm)));
		rd.fillText(" ", ((200 * fm) + (20 * fm)), (topo + (236 * fm)));
		rd.fillText(" ", ((200 * fm) + (20 * fm)), (topo + (276 * fm)));
		rd.fillText(" ", ((200 * fm) + (20 * fm)), (topo + (316 * fm)));
		rd.fillText(" ", ((200 * fm) + (20 * fm)), (topo + (356 * fm)));
		rd.fillText(" ", ((200 * fm) + (20 * fm)), (topo + (396 * fm)));
		if (drawbutton(1, ((1170 * fm) - (75 * avm)), (topo + (430 * fm)), 150, 60, "#0075D8", "#299DFF", "#003F74", "#006AC4", 0, "Next ", 18, 0.9, btimg[2], 0.9, true)) {
			dudo = 250;
			ifase++;
		}
		if (enter == 1) {
			ifase++;
			dudo = 250;
			enter = 2;
		}
	}
	if (ifase == 7) {
		rd.letterSpacing = "0px";
		rd.font = "" + (30 * fm) + "px verd";
		rd.textBaseline = "middle";
		rd.textAlign = "left";
		rd.fillStyle = "#002748";
		rd.fillText("Music Credits", ((200 * fm) + (20 * fm)), (topo + (36 * fm)));
		rd.fillText("this is a placeholder screen....", ((200 * fm) + (20 * fm)), (topo + (76 * fm)));
		rd.fillText(" ", ((200 * fm) + (20 * fm)), (topo + (116 * fm)));
		rd.fillText(" ", ((200 * fm) + (20 * fm)), (topo + (156 * fm)));
		rd.fillText(" ", ((200 * fm) + (20 * fm)), (topo + (196 * fm)));
		rd.fillText(" ", ((200 * fm) + (20 * fm)), (topo + (236 * fm)));
		rd.fillText(" ", ((200 * fm) + (20 * fm)), (topo + (276 * fm)));
		rd.fillText(" ", ((200 * fm) + (20 * fm)), (topo + (316 * fm)));
		rd.fillText(" ", ((200 * fm) + (20 * fm)), (topo + (356 * fm)));
		rd.fillText(" ", ((200 * fm) + (20 * fm)), (topo + (396 * fm)));
		if (enter == 1) {
			ifase = 4;
			dudo = 250;
			enter = 2;
		}
	}
	if (ifase > 0) {
		if (drawbutton(4, ((240 * fm) + (75 * avm)), (topo + (560 * fm) - (65 * avm)), 150, 60, "#0075D8", "#299DFF", "#003F74", "#006AC4", 3, " Back", 18, 0.9, btimg[3], 0.9, false)) {
			if (ifase == 7) {
				ifase--;
			}
			if (ifase == 6) {
				ifase--;
			}
			ifase--;
			dudo = 250;
		}
	}
	if (ifase < 4) {
		if (drawbutton(3, ((1280 * fm) - (70 * fm) - (100 * avm)), (topo + (560 * fm) - (65 * avm)), 200, 60, "#0075D8", "#299DFF", "#003F74", "#006AC4", 0, "Next ", 20, 0.9, btimg[1], 0.9, true)) {
			ifase++;
			dudo = 250;
		}
		if (enter == 1) {
			ifase++;
			dudo = 250;
			enter = 2;
		}
	}
	if (ifase == 4) {
		if (drawbutton(3, ((1280 * fm) - (70 * fm) - (110 * avm)), (topo + (560 * fm) - (65 * avm)), 220, 60, "#0075D8", "#299DFF", "#003F74", "#006AC4", 0, "Finish ", 20, 0.9, btimg[1], 0.9, true)) {
			if (instmain) {
				gameState = 1;
				playMainMenuMusic();
			} else {
				gameState = 11;
			}
		}
		if (enter == 1) {
			if (instmain) {
				gameState = 1;
				playMainMenuMusic();
			} else {
				gameState = 11;
			}
			enter = 2;
		}
	}
	var onabtn = false;
	var mnms = nms;
	if (mnms < 1) {
		mnms = 1;
	}
	for (var i = 0; i < mnms; i++) {
		if (wasonit[i] != 0) {
			onabtn = true;
		}
	}
	if ((!onabtn) && (mdown)) {
		if (instmain) {
			gameState = 1;
			playMainMenuMusic();
		} else {
			gameState = 11;
		}
		mdown = false;
	}
}
function resetgame() {
	rd.fillStyle = "#000000";
	rd.fillRect(0, 0, canw, canh);
	var lefy = ((canw - (1280 * mh)) / 2);
	rd.drawImage(mainbg, lefy, 0, (1280 * mh), canh);
	var fm = mw;
	if ((mw / mh) > 1.2) {
		fm *= (1.2 / (mw / mh));
	}
	if (aflk) {
		aflk = false;
	} else {
		aflk = true;
	}
	if (dudo > 0) {
		if (aflk) {
			ondud = Math.floor(Math.random() * 6);
			if (ondud == 6) {
				ondud = 5;
			}
		}
		dudo--;
	} else {
		ondud = 2;
	}
	rd.drawImage(insano[ondud], (10 * fm), (260 * mh), (274 * fm * 0.7), (341 * fm * 0.7));
	var topo = ((260 * mh) - (200 * fm));
	rd.fillStyle = "#FFFFFF";
	rd.globalAlpha = 0.7;
	floatytalk((200 * fm), topo, (1060 * fm), (570 * fm), (20 * fm));
	rd.globalAlpha = 1;
	rd.letterSpacing = "0px";
	rd.font = "" + (30 * fm) + "px verd";
	rd.textBaseline = "middle";
	rd.textAlign = "left";
	rd.fillStyle = "#002748";
	rd.fillText("Reset your Game", ((200 * fm) + (20 * fm)), (topo + (36 * fm)));
	rd.fillText("Would you like to play the game from the beginning again?", ((200 * fm) + (20 * fm)), (topo + (76 * fm)));
	rd.fillText("Note! This will delete all your saved unlocked cars and stages", ((200 * fm) + (20 * fm)), (topo + (156 * fm)));
	rd.fillText("and will start the game like it was never played before!", ((200 * fm) + (20 * fm)), (topo + (196 * fm)));
	rd.fillText("Challenge yourself again and reset the game now?", ((200 * fm) + (20 * fm)), (topo + (276 * fm)));
	if (drawbutton(3, (730 * fm), (topo + (410 * fm) - (65 * avm)), 500, 60, "#0075D8", "#299DFF", "#003F74", "#006AC4", 1, "Yes! Reset my game now", 20, 0.9, null, 0, false)) {}
	if (drawbutton(4, ((240 * fm) + (100 * avm)), (topo + (560 * fm) - (65 * avm)), 200, 60, "#0075D8", "#299DFF", "#003F74", "#006AC4", 3, " Cancel", 18, 0.9, btimg[3], 0.9, false)) {
		gameState = 1;
	}
}
var wasu = false, wasd = false, wasl = false, wasr = false, wash = false, wast = false;
var unlocked = 1;
//var rewlocked = [1, 1, 1, 1];
//var tiplocked = 0;
var sel = [0, 0, 0, 0, 0, 0, 0];
//var ncars = 4; //???
var im = 0;
var oncheckpoint = -1;
var onlastcheck = false;
var chkflk = 0;
var arrace = false;
var ana = 0, cntan = 0, cntovn = 0;
var flk = false;
var winner = false;
var raceStartCountdown = 0;
var countdownAccum = 0;
var countdownTicked = true;
var iclear = 0;
var holdcnt = 0;
var gocnt = 0;
var gocntdrop = 0;
var looped = 1;
var tcnt = 30;
var tflk = false;
var say = "";
var wasay = false;
var adj = [["Cool", "Alright", "Nice"], ["Wicked", "Amazing", "Super"], ["Awesome", "Ripping", "Radical"], ["What the...?", "You're a super star!!!!", "Who are you again...?"], ["surf style", "off the lip", "bounce back"]];
var exlm = ["!", "!!", "!!!"];
var loopin = "", spin = "", asay = "";
var auscnt = 45;
var aflk = false;
var pwcnt = 0;
var pwflk = false;
var dmcnt = 0;
var dmflk = false;
var dmflk2 = false;
var cntwis = 0;
var dested = [];
var onbreplay = 0;
var flw = 2;
var flh = 1;
var flwg = false;
var flhg = false;
function inishinter() {
	oncheckpoint = -1;
	onlastcheck = false;
	chkflk = 0;
	arrace = false;
	ana = 0;
	cntan = 0;
	cntovn = 0;
	tcnt = 30;
	wasay = false;
	pwcnt = 0;
	auscnt = 45;
	pnext = 0;
	pback = 0;
	
	if (instantRaceStart) {
		raceStartCountdown = 0;
	} else {
		raceStartCountdown = 186;
	}
	
	gocnt = 0;
	gocntdrop = 0;
	iclear = 0;
	for (var i = 0; i < 7; i++) {
		dested[i] = 0;
	}
	holdcnt = 0;
	camode = 0;
	cim = 0;
	onpausefr = false;
	cntwis = 0;
	dmcnt = 0;
	onbreplay = 0;
	flw = 2;
	flh = 0.5;
	for (var i = 0; i < ncars; i++) {
		u[i].arrace = false;
		u[i].zyinv = false;
	}
}
function drawinter() {
	rd.clearRect(0, 0, canw, canh);
	if (isphone) {
		if (wasl) {
			rd.globalAlpha = 0.4;
		}
		rd.drawImage(contimg[0], ((130 * mw) - (64 * avm)), ((622 * mh) - (128 * avm)), (128 * avm), (128 * avm));
		rd.globalAlpha = 1;
		if (wasr) {
			rd.globalAlpha = 0.4;
		}
		rd.drawImage(contimg[1], ((320 * mw) - (64 * avm)), ((662 * mh) - (128 * avm)), (128 * avm), (128 * avm));
		rd.globalAlpha = 1;
		if (wasu) {
			rd.globalAlpha = 0.4;
		}
		rd.drawImage(contimg[3], ((1150 * mw) - (64 * avm)), ((622 * mh) - (128 * avm)), (128 * avm), (128 * avm));
		rd.globalAlpha = 1;
		if (wasd) {
			rd.globalAlpha = 0.4;
		}
		rd.drawImage(contimg[2], ((960 * mw) - (64 * avm)), ((662 * mh) - (128 * avm)), (128 * avm), (128 * avm));
		rd.globalAlpha = 1;
		if (wash) {
			rd.globalAlpha = 0.4;
		}
		rd.drawImage(contimg[4], ((1260 * mw) - (154 * avm)), ((440 * mh) - (111 * avm)), (154 * avm), (111 * avm));
		rd.globalAlpha = 1;
		if ((ncars != 1) && (cp.stage != 1 || unlocked != 1)) {
			if (wast) {
				rd.globalAlpha = 0.4;
			}
			rd.drawImage(contimg[5], (20 * mw), ((440 * mh) - (111 * avm)), (154 * avm), (111 * avm));
			rd.globalAlpha = 1;
		}
		if (wasu) {
			u[im].up = false;
			wasu = false;
		}
		if (wasd) {
			u[im].down = false;
			wasd = false;
		}
		if (wasl) {
			u[im].left = false;
			wasl = false;
		}
		if (wasr) {
			u[im].right = false;
			wasr = false;
		}
		if (wash) {
			u[im].handb = false;
			wash = false;
		}
		var notwast = 0;
		if (mdown) {
			for (var i = 0; i < nms; i++) {
				var onkbt = false;
				var onkb = -1;
				var xpr = [(130 * mw), (320 * mw), (1150 * mw), (960 * mw), ((1260 * mw) - (77 * avm)), ((20 * mw) + (77 * avm))];
				var ypr = [((622 * mh) - (64 * avm)), ((662 * mh) - (64 * avm)), ((622 * mh) - (64 * avm)), ((662 * mh) - (64 * avm)), ((440 * mh) - (55.5 * avm)), ((440 * mh) - (55.5 * avm))];
				var pyclos = (200 * avm);
				var nkb = 6;
				if (ncars == 1) {
					nkb = 5;
				}
				if ((cp.stage == 1) && (unlocked == 1)) {
					nkb = 5;
				}
				var touchX = xm[i] * (window.inputScaleX || 1);
var touchY = ym[i] * (window.inputScaleY || 1);
				
				for (var k = 0; k < nkb; k++) {
					var pypr = py(xpr[k], touchX, ypr[k], touchY);
					if (pypr < pyclos) {
						pyclos = pypr;
						onkb = k;
					}
				}
				if (onkb == 0) {
					u[im].left = true;
					wasl = true;
				}
				if (onkb == 1) {
					u[im].right = true;
					wasr = true;
				}
				if (onkb == 2) {
					u[im].up = true;
					wasu = true;
				}
				if (onkb == 3) {
					u[im].down = true;
					wasd = true;
				}
				if (onkb == 4) {
					u[im].handb = true;
					wash = true;
				}
				if (onkb == 5) {
					if (!wast) {
						if (u[0].arrace) {
							u[0].arrace = false;
						} else {
							u[0].arrace = true;
						}
						wast = true;
					}
					onkbt = true;
				}
			}
			if (!onkbt) {
				notwast++;
			}
		}
		if (notwast == nms) {
			wast = false;
		}
	}
	var holdit = false;
	if ((cp.wasted == (ncars - 1)) && (ncars != 1)) {
		drawcs(132, "You Wasted 'em!", 0, 0, 0, 3);
		if (aflk) {
			drawcs(192, "You Won, all cars have been wasted!", 0, 0, 0, 0);
			aflk = false;
		} else {
			drawcs(192, "You Won, all cars have been wasted!", 0, 128, 255, 0);
			aflk = true;
		}
		if (!cp.haltall) {
			playsnd("wastedthem", 1);
		}
		cp.haltall = true;
		holdit = true;
		winner = true;
	}
	if (!holdit) {
		if ((dest[0]) && (cntwis == 16)) {
			drawcs(132, "You're Wasted!", 0, 0, 0, 3);
			holdit = true;
			winner = false;
		}
	}
	if ((cntdest[0] != 0) && (cntwis < 16)) {
		cntwis++;
		if (cntwis == 1) {
			playsnd("wasted", 1);
		}
		if (cntwis == 13) {
			playsnd("wasted", 1);
		}
		if (cntwis == 15) {
			playsnd("firewasted", 1);
		}
	}
	if (!holdit) {
		for (var i = 0; i < ncars; i++) {
			if ((cp.clear[i] == (cp.nlaps * cp.nsp)) && (cp.pos[i] == 0)) {
				if (i == im) {
					drawcs(132, "You Won!", 0, 0, 0, 3);
					if (aflk) {
						drawcs(192, "You finished first, nice job!", 0, 0, 0, 0);
						aflk = false;
					} else {
						drawcs(192, "You finished first, nice job!", 0, 128, 255, 0);
						aflk = true;
					}
					winner = true;
					if (!cp.haltall) {
						playsnd("finishedfirst", 1);
					}
				} else {
					drawcs(132, "You Lost!", 0, 0, 0, 3);
					if (aflk) {
						drawcs(192, "" + carDefinition.names[sel[i]] + " finished first, race over!", 0, 0, 0, 0);
						aflk = false;
					} else {
						drawcs(192, "" + carDefinition.names[sel[i]] + " finished first, race over!", 0, 128, 255, 0);
						aflk = true;
					}
					winner = false;
				}
				cp.haltall = true;
				holdit = true;
			}
		}
	}
	if (holdit) {
		holdcnt += tpsScale;
		var exitnow = false;
		if ((u[0].handb) && (holdcnt > 50)) {
			exitnow = true;
			u[0].handb = false;
		}
		if (enter == 1) {
			exitnow = true;
			enter = 2;
		}
		if (holdcnt >= 100) exitnow = true;
		if (exitnow) {
			if (engstarted) {
				engsource.loop = false;
				engstarted = false;
			}
			stopstagetrack();
			gameState = 14;
			afteradend();
		}
	} else {
		if (holdcnt != 0) {
			holdcnt = 0;
		}

		if (((enter == 1) || (escape)) && (raceStartCountdown <= 65)) {
			escape = false;
			enter = false;
			onhip = 0;
			stopstagetrack();
			gameplayStop();
			if (engstarted) {
				engsource.loop = false;
				engstarted = false;
			}
			gameState = 11;
		}
	}
	if (raceStartCountdown <= 65) {
		if ((ncars != 1) && (arrace != u[im].arrace) && (cp.stage != 16)) {
			arrace = u[im].arrace;
			if (arrace) {
				wasay = true;
				say = " Arrow now pointing at >  CARS";
				tcnt = -5;
			}
			if (!arrace) {
				wasay = false;
				say = " Arrow now pointing at >  TRACK";
				tcnt = -5;
				cntan = 20;
			}
		}
		if ((!holdit) && (raceStartCountdown == 0) && (camode == 0) && (cp.stage != 16)) {
			arrow(point[im], missedcp[im], arrace);
			if ((!arrace) && (auscnt == 45) && (capcnt[im] == 0)) {
				if (missedcp[im] > 0) {
					if ((missedcp[im] > 15) && (missedcp[im] < 50)) {
						if (flk) {
							drawcs(112, "Checkpoint Missed!", 255, 0, 0, 1);
						} else {
							drawcs(112, "Checkpoint Missed!", 255, 128, 0, 2);
						}
					}
					if (frgm >= physicsMultiplier) {
						missedcp[im]++;
						if (missedcp[im] == 70) {
							missedcp[im] = -2;
						}
					}
				} else {
					if ((carIsGrounded[im]) && (cntovn < 70)) {
						if (frgm >= physicsMultiplier) {
							if (Math.abs(ana) > 100) {
								cntan++;
							} else {
								if (cntan != 0) {
									cntan--;
								}
							}
						}
						if (cntan > 40) {
							if (frgm >= physicsMultiplier) {
								cntovn++;
							}
							cntan = 40;
							if (flk) {
								drawcs(112, "Wrong Way!", 255, 128, 0, 1);
								flk = false;
							} else {
								drawcs(112, "Wrong Way!", 255, 0, 0, 2);
								flk = true;
							}
						}
					}
				}
			}
		}
		rd.letterSpacing = "1px";
		rd.font = "" + (11 * (mh + mw)) + "px adventure";
		rd.textBaseline = "middle";
		rd.textAlign = "left";
		rd.fillStyle = "#000000";
		rd.fillText("Lap:", (10 * avm), (19 * avm));
		rd.fillText("Wasted:", (130 * avm), (19 * avm));
		var adln = 0;
		if (isphone) {
			adln = 70;
		}
		rd.fillText("Position:", ((60 + adln) * avm), (55 * avm));
		rd.letterSpacing = "2px";
		rd.fillStyle = "#000078";
		rd.fillText("" + (nlaps[0] + 1) + "/" + cp.nlaps + "", (68 * avm), (19 * avm));
		rd.fillText("" + cp.wasted + "/" + (ncars - 1) + "", (230 * avm), (19 * avm));
		var rank = "th";
		if (cp.pos[0] == 2) {
			rank = "rd";
		}
		if (cp.pos[0] == 1) {
			rank = "nd";
		}
		if (cp.pos[0] == 0) {
			rank = "st";
		}
		rd.letterSpacing = "1px";
		rd.font = "" + (15 * (mh + mw)) + "px adventure";
		rd.fillText("" + (cp.pos[0] + 1), ((177 + adln) * avm), (56 * avm));
		rd.font = "" + (11 * (mh + mw)) + "px adventure";
		rd.fillStyle = "#000000";
		rd.fillText(rank, ((196 + adln) * avm), (55 * avm));
		if ((!isphone) && (ncars != 1) && (cp.stage != 1 || unlocked != 1)) {
			if (arrace) {
				if (drawbutton(1, (80 * avm), (90 * avm), 100, 60, "#7DBDFF", "#7872FF", "#1767B9", "#2018C2", 0, "A", 22, 0.76, btimg[0], 1, false)) {
					u[0].arrace = false;
				}
			} else {
				if (drawbutton(1, (80 * avm), (90 * avm), 100, 60, "#89C800", "#CADC00", "#4B6E00", "#778200", 0, "A", 22, 0.76, btimg[0], 1, false)) {
					u[0].arrace = true;
				}
			}
		}
		//rd.fillText(("remember to disable ai always fixing"), (130 * avm), (100 * avm)); //debug string
		//console.log(loop[0]);
		var lalign = (canw - (290 * avm));
		if ((canw / canh) < 1.3) {
			lalign = (canw - (200 * avm));
		}
		rd.font = "" + (11 * (mh + mw)) + "px adventure";
		rd.textAlign = "right";
		rd.fillStyle = "#000000";
		rd.fillText("Damage", (lalign - (15 * avm)), (19 * avm));
		rd.fillText("Power", (lalign - (15 * avm)), (55 * avm));
		var trav = (98 * (hitmag[0] / carDefinition.maxmag[car[0].typ]));
		if (trav > 98) {
			//trav = 98;
		}
		var r = 0;
		var g = 255;
		var b = 0;
		if (trav > 33) {
			r = (200 + (189 * ((trav - 33) / 65)));
			g = (200 - (189 * ((trav - 33) / 65)));
		}
		if (trav > 70) {
			if (dmcnt < 10) {
				if (dmflk) {
					g = 170;
					dmflk = false;
				} else {
					dmflk = true;
				}
			}
			if (frgm >= physicsMultiplier) {
				dmcnt++;
			}
			if (dmcnt > (167 - (trav * 1.5))) {
				dmcnt = 0;
			}
		}
		drawbar(lalign, (6 * avm), "#FC4D00", "#B20000", "rgb(" + r + "," + g + "," + b + ")", (trav / 98));
		r = 128;
		if (power[0] == 98) {
			r = 64;
		}
		g = (190 + (power[0] * 0.37));
		b = 255;
		if ((auscnt < 45) && (aflk)) {
			//r = 128;
			//g = 244;
			//b = 255;
			r = 200;
			g = 80;
			b = 255;
		}
		drawbar(lalign, (42 * avm), "#00B0DC", "#005C96", "rgb(" + r + "," + g + "," + b + ")", (power[0] / 98));
		var adwn = 0;
		if ((canw / canh) < 1.3) {
			adwn = (76 * avm);
		}
		var onycl = oncla(2, (canw - (87 * avm)), ((10 * avm) + adwn), (77 * avm), (53 * avm));
		if (onycl != 2) {
			rd.drawImage(muimg[onycl], (canw - (87 * avm)), ((10 * avm) + adwn), (77 * avm), (53 * avm));
		} else {
			if (!holdit) {
				onhip = 0;
				stopstagetrack();
				gameplayStop();
				if (engstarted) {
					engsource.loop = false;
					engstarted = false;
				}
				gameState = 11;
			}
		}
		onycl = oncla(3, (canw - (77.5 * avm)), ((73 * avm) + adwn), (58 * avm), (42 * avm));
		if (onycl == 1) {
			rd.globalAlpha = 0.5;
		}
		if (onycl == 2) {
			if (!mutegame) {
				mutegame = true;
				if (engstarted) {
					engsource.loop = false;
					engstarted = false;
				}
			} else {
				mutegame = false;
			}
		}
		if (!mutegame) {
			onycl = 2;
		} else {
			onycl = 3;
		}
		rd.drawImage(muimg[onycl], (canw - (77.5 * avm)), ((73 * avm) + adwn), (58 * avm), (42 * avm));
		rd.globalAlpha = 1;
		onycl = oncla(4, (canw - (77.5 * avm)), ((125 * avm) + adwn), (58 * avm), (42 * avm));
		if (onycl == 1) {
			rd.globalAlpha = 0.5;
		}
		if (onycl == 2) {
			if (!mutemusic) {
				mutemusic = true;
			} else {
				mutemusic = false;
			}
			if (mutestart) {
				mutestart = false;
			}
		}
		if (!mutemusic) {
			onycl = 4;
		} else {
			onycl = 5;
		}
		rd.drawImage(muimg[onycl], (canw - (77.5 * avm)), ((125 * avm) + adwn), (58 * avm), (42 * avm));
		rd.globalAlpha = 1;
	}
	if (!holdit) {
		if ((raceStartCountdown != 0 || gocntdrop > 4) && (raceStartCountdown < 65)) {
			if (raceStartCountdown == 63 && countdownTicked) {
				gocnt = 3;
				gocntdrop = 16;
				playsnd("three", 1);
			}
			if (raceStartCountdown == 41 && countdownTicked) {
				gocnt = 2;
				gocntdrop = 16;
				playsnd("two", 1);
			}
			if (raceStartCountdown == 24 && countdownTicked) {
				gocnt = 1;
				gocntdrop = 16;
				playsnd("one", 1);
			}
			if (raceStartCountdown == 2 && countdownTicked) {
				gocnt = 0;
				gocntdrop = 16;
				playsnd("go", 1);
			}
			var duds = 0;
			if ((raceStartCountdown <= 63) && (raceStartCountdown > 52)) {
				duds = 1;
			}
			if ((raceStartCountdown <= 41) && (raceStartCountdown > 32)) {
				duds = 4;
			}
			if ((raceStartCountdown <= 24) && (raceStartCountdown > 13)) {
				duds = 2;
			}
			if (raceStartCountdown <= 2) {
				duds = 3;
			}
			if ((raceStartCountdown == 0) && (gocntdrop < 7)) {
				duds = 1;
			}
			rd.globalAlpha = 0.6;
			rd.drawImage(insano[duds], ((640 * mw) - (230 * avm)), (10 * mh), (274 * avm * 0.7), (341 * avm * 0.7));
			rd.globalAlpha = 1;
		}
		if (gocntdrop != 0) {
			if (gocnt != 0) {
				drawcs(100, "" + gocnt, 0, 0, 0, 3);
			} else {
				drawcs(100, "Go!", 0, 0, 0, 3);
			}
			if (countdownTicked && gocntdrop > 0) gocntdrop--;
		}
		if (looped != 0) {
			if ((loop[0] == 2) && ((Math.abs(travxy[0]) > 110) || (Math.abs(travzy[0]) > 110))) {
				looped = 0;
			}
			if ((looped == 1) && (!carIsGrounded[0])) {
				looped = 2;
			}
		}
		if (power[im] < 40) {
			if ((tcnt == 30) && (auscnt == 45) && (carIsGrounded[im]) && (capcnt[im] == 0)) {
				if (looped != 3) {
					if ((pwcnt < 70) || ((pwcnt < 100) && (looped != 0))) {
						if (pwflk) {
							drawcs(176, "Power low, perform stunt!", 0, 0, 200, 0);
							pwflk = false;
						} else {
							drawcs(176, "Power low, perform stunt!", 255, 100, 0, 0);
							pwflk = true;
						}
					}
				} else {
					if (pwcnt < 100) {
						if (pwflk) {
							drawcs(176, "Try to flip your car in the air to preform stunts!", 0, 0, 200, 0);
							pwflk = false;
						} else {
							drawcs(176, "Try to flip your car in the air to preform stunts!", 255, 100, 0, 0);
							pwflk = true;
						}
					}
				}
				if (frgm >= physicsMultiplier) {
					pwcnt++;
				}
				if (pwcnt == 300) {
					pwcnt = 0;
					if (looped >= 2) {
						looped++;
						if (looped == 5) {
							looped = 3;
						}
					}
				}
			}
		} else {
			if (pwcnt != 0) {
				pwcnt = 0;
			}
		}
		if (capcnt[im] == 0) {
			if (tcnt < 30) {
				if (tflk) {
					drawcs(167, say, 0, 0, 0, 0);
					tflk = false;
				} else {
					if (!wasay) {
						drawcs(167, say, 0, 128, 255, 0); /* i disabled adventure for power messages cos personal preference */
					} else {
						drawcs(167, say, 255, 128, 0, 0);
					}
					tflk = true;
				}
				if (frgm >= physicsMultiplier) {
					tcnt++;
				}
			} else {
				if (wasay) {
					wasay = false;
				}
			}
			if (auscnt < 45) {
				if (aflk) {
					drawcs(136, asay, 98, 176, 255, 0);
					aflk = false;
				} else {
					drawcs(136, asay, 0, 128, 255, 0);
					aflk = true;
				}
				if (frgm >= physicsMultiplier) {
					auscnt++;
				}
			}
		} else {
			if (tflk) {
				drawcs(176, "Bad Landing!", 0, 0, 200, 1);
				tflk = false;
			} else {
				drawcs(176, "Bad Landing!", 255, 100, 0, 1);
				tflk = true;
			}
		}
		if ((trcnt[im] == 10) && (frgm >= physicsMultiplier)) {
			loopin = "";
			spin = "";
			asay = "";
			var lp = 0;
			while (travzy[im] > 225) {
				travzy[im] -= 360;
				lp++;
			}
			while (travzy[im] < -225) {
				travzy[im] += 360;
				lp--;
			}
			if (lp == 1) {
				loopin = "Forward loop";
			}
			if (lp == 2) {
				loopin = "double Forward";
			}
			if (lp == 3) {
				loopin = "triple Forward";
			}
			if (lp >= 4) {
				loopin = "massive Forward looping";
			}
			if (lp == -1) {
				loopin = "Backloop";
			}
			if (lp == -2) {
				loopin = "double Back";
			}
			if (lp == -3) {
				loopin = "triple Back";
			}
			if (lp <= -4) {
				loopin = "massive Back looping";
			}
			if (lp == 0) {
				if ((ftab[im]) && (btab[im])) {
					loopin = "Tabletop and reversed Tabletop";
				} else {
					if (ftab[im] || btab[im]) {
						loopin = "Tabletop";
					}
				}
			}
			if ((lp > 0) && (btab[im])) {
				loopin = "Hanged " + loopin;
			}
			if ((lp < 0) && (ftab[im])) {
				loopin = "Hanged " + loopin;
			}
			if (loopin != "") {
				asay += " " + loopin;
			}
			lp = 0;
			travxy[im] = Math.abs(travxy[im]);
			while (travxy[im] > 270) {
				travxy[im] -= 360;
				lp++;
			}
			if ((lp == 0) && (rtab[im])) {
				if (loopin == "") {
					spin = "Tabletop";
				} else {
					spin = "Flipside";
				}
			}
			if (lp == 1) {
				spin = "Rollspin";
			}
			if (lp == 2) {
				spin = "double Rollspin";
			}
			if (lp == 3) {
				spin = "triple Rollspin";
			}
			if (lp >= 4) {
				spin = "massive Roll spinning";
			}
			lp = 0;
			var beyond = false;
			travxz[im] = Math.abs(travxz[im]);
			while (travxz[im] > 90) {
				travxz[im] -= 180;
				lp += 180;
				if (lp > 900) {
					lp = 900;
					beyond = true;
				}
			}
			if (lp != 0) {
				if ((loopin == "") && (spin == "")) {
					asay += " " + lp;
					if (beyond) {
						asay += " and beyond";
					}
				} else {
					if (spin != "") {
						if (loopin == "") {
							asay += " " + spin;
						} else {
							asay += " with " + spin;
						}
					}
					asay += " by " + lp;
					if (beyond) {
						asay += " and beyond";
					}
				}
			} else {
				if (spin != "") {
					if (loopin == "") {
						asay += " " + spin;
					} else {
						asay += " by " + spin;
					}
				}
			}
			if (asay != "") {
				auscnt -= 15;
			}
			if (loopin != "") {
				auscnt -= 25;
			}
			if (spin != "") {
				auscnt -= 25;
			}
			if (lp != 0) {
				auscnt -= 25;
			}
			if (auscnt < 45) {
				playsnd("powerup", 1);
				if (onautocorrect) {
					onautocorrect--;
				}
				if (auscnt < -20) {
					auscnt = -20;
				}
				var prp = 0;
				if (powerup[im] > 20) {
					prp = 1;
				}
				if (powerup[im] > 40) {
					prp = 2;
				}
				if (powerup[im] > 150) {
					prp = 3;
				}
				if (surfer[im]) {
					asay = " " + adj[4][Math.floor(Math.random() * 2.99)] + asay;
				}
				if (prp != 3) {
					asay = adj[prp][Math.floor(Math.random() * 2.99)] + asay + exlm[prp];
				} else {
					asay = adj[prp][Math.floor(Math.random() * 2.99)];
				}
				if (!wasay) {
					tcnt = auscnt;
					if (power[im] != maxPower) {
						say = "Power up " + Math.floor(100 * powerup[im] / 98) + "%";
					} else {
						say = "Power To The MAX";
					}
				}
			}
		}
		if (car[0].fcnt == 2) {
			if (!wasay) {
				say = "Car Fixed";
				tcnt = 0;
			}
		}
		if (ncars != 1) {
			for (var i = 0; i < ncars; i++) {
				if ((dested[i] != cp.dested[i]) && (i != im)) {
					dested[i] = cp.dested[i];
					if (dested[i] == 1) {
						wasay = true;
						say = "" + carDefinition.names[sel[i]] + " has been wasted!";
						tcnt = -15;
					}
					if (dested[i] == 2) {
						wasay = true;
						say = "You wasted " + carDefinition.names[sel[i]] + "!";
						tcnt = -15;
					}
				}
			}
		}
		if ((iclear != clear[im]) && (clear[im] != 0)) {
			if (!wasay) {
				say = "Checkpoint!";
				tcnt = 15;
			}
			iclear = clear[im];
			playsnd("checkpoint", 1);
			cntovn = 0;
			if (cntan != 0) {
				cntan = 0;
			}
		}
	}
}
var shownbordo = 0;
function drawonbordo() {
	var fm = mw;
	if ((mw / mh) > 1.2) {
		fm *= (1.2 / (mw / mh));
	}
	var topo = ((260 * mh));
	if (pwflk) {
		pwflk = false;
	} else {
		pwflk = true;
	}
	if (raceStartCountdown > 130) {
		if (pwflk) {
			ondud = Math.floor(Math.random() * 6);
			if (ondud == 6) {
				ondud = 5;
			}
		}
	} else {
		ondud = 2;
	}
	rd.drawImage(insano[ondud], (10 * fm), topo, (274 * fm * 0.7), (341 * fm * 0.7));
	rd.fillStyle = "#FFFFFF";
	rd.globalAlpha = 0.7;
	var fldn = 250;
	if (cp.stage == 4) {
		fldn = 280;
	}
	floatytalk((200 * fm), topo, (1060 * fm), (fldn * fm), (20 * fm));
	rd.globalAlpha = 1;
	rd.letterSpacing = "0px";
	rd.font = "" + (30 * fm) + "px verd";
	rd.textBaseline = "middle";
	rd.textAlign = "left";
	rd.fillStyle = "#002748";
	if (cp.stage == 2) {
		rd.fillText("Preform stunts to power up your car!", ((200 * fm) + (20 * fm)), (topo + (36 * fm)));
	}
	if (cp.stage == 4) {
		rd.fillText("It is easier to just waste the other cars in this stage!", ((200 * fm) + (20 * fm)), (topo + (36 * fm)));
	}
	if (cp.stage == 2) {
		rd.font = "" + (50 * fm) + "px verd";
		rd.fillText("=", (770 * fm), (topo + (80 * fm) + (55 * avm)));
		rd.drawImage(inst[4], ((200 * fm) + (90 * fm)), (topo + (70 * fm)), (464 * fm), (150 * fm));
		rd.letterSpacing = "1px";
		rd.font = "" + (11 * (mh + mw)) + "px adventure";
		rd.textAlign = "right";
		rd.fillStyle = "#000000";
		rd.fillText("Power", ((945 * fm) - (15 * avm)), (topo + (80 * fm) + (55 * avm)));
		var r = 128;
		var g = (190 + (70 * 0.37));
		var b = 255;
		drawbar((945 * fm), (topo + (80 * fm) + (42 * avm)), "#00B0DC", "#005C96", "rgb(" + r + "," + g + "," + b + ")", (70 / 98));
	}
	if (cp.stage == 4) {
		rd.drawImage(inst[1], ((200 * fm) + (70 * fm) + (200 * fm)), (topo + (60 * fm)), (485 * fm), (206 * fm));
	}
}
function afteradend() {
	if (htyp) {
		cntreps = 0;
		adv = Math.floor(90 * Math.random());
		vxz = Math.floor(360 * Math.random());
		hrewindhreplay();
		
	} else {
		iniend();
		gameState = 12;
	}
	resumestagetrack();
}
function drawreplay() {
	rd.clearRect(0, 0, canw, canh);
	rd.letterSpacing = "1px";
	rd.font = "" + (20 * (mh + mw)) + "px adventure";
	rd.textAlign = "left";
	rd.textBaseline = "middle";
	rd.fillStyle = "rgb(0,32,64)";
	rd.fillText("REPLAY", (20 * mw), (35 * mh));
	if (drawbutton(1, (canw - (100 * avm) - (30 * mw)), (canh - (60 * avm) - (30 * mh)), 170, 60, "#019DFF", "#01EAFF", "#004A78", "#016D77", 0, "Exit ", 20, 0.7, btimg[1], 0.7, false)) {
		onbreplay = 2;
	}
	if (enter == 1) {
		onbreplay = 2;
		enter = 2;
	}
	if (onbreplay == 1) {
		fastforwardexit();
	}
	if (fr > 425) {
		rd.fillStyle = "#000000";
		rd.fillRect(0, 0, canw, canh);
	}
	if (onbreplay) {
		rd.globalAlpha = 0.7;
		rd.fillStyle = "#000000";
		rd.fillRect(0, 0, canw, canh);
		rd.globalAlpha = 1;
		onbreplay--;
	}
}
var cntreps = 0;
var rmode = 0;
var holdf = 0;
var lwit = false;
var onpausefr = false;
function drawhreplay() {
	rd.clearRect(0, 0, canw, canh);
	rd.letterSpacing = "1px";
	rd.font = "" + (24 * (mh + mw)) + "px adventure";
	rd.textAlign = "center";
	rd.textBaseline = "middle";
	var grd = rd.createLinearGradient((640 * mw), ((40 * mh) - (10 * avm)), (640 * mw), ((40 * mh) + (10 * avm)));
	grd.addColorStop(0, "#006ED4");
	grd.addColorStop(1, "#A3E6FF");
	rd.fillStyle = grd;
	rd.fillText("Game Highlight", (640 * mw), (40 * mh));
	rd.strokeStyle = "#003E78";
	rd.lineWidth = (1.5 * avm);
	rd.strokeText("Game Highlight", (640 * mw), (40 * mh));
	if (htyp == 1) {
		if (cp.stage > 2) {
			drawcs(90, "Stunts!", 0, 32, 64, 1);
		} else {
			drawcs(90, "Best Stunt!", 0, 32, 64, 1);
		}
		if (rmode == 98) {
			if (holdf == 4 || holdf == 7 || holdf == 44 || holdf == 47 || holdf == 94 || holdf == 97) {
				rd.globalAlpha = 0.5;
				rd.fillStyle = "#FFFFFF";
				rd.fillRect(0, 0, canw, canh);
				rd.globalAlpha = 1;
			}
		}
		if (rmode == 43) {
			if ((holdf >= 1) && (holdf < 43)) {
				if ((holdf % Math.floor(2 + (Math.random() * 3)) == 0) && (!lwit)) {
					rd.globalAlpha = 0.5;
					rd.fillStyle = "#FFFFFF";
					rd.fillRect(0, 0, canw, canh);
					rd.globalAlpha = 1;
					lwit = true;
				} else {
					lwit = false;
				}
			}
		}
		if ((fr > hat) && (holdf != rmode)) {
			holdf++;
		}
		camode = 1;
		cim = 0;
		onpausefr = false;
		if (holdf == 0 || holdf == rmode) {
			fr++;
			if (fr == 430) {
				fr = 0;
				holdf = 0;
				hrewindhreplay();
				cntreps++;
			}
		} else {
			onpausefr = true;
		}
	}
	if (htyp == 2) {
		drawcs(90, "Wasted!", 0, 32, 64, 1);
		if (rmode == 95) {
			if (holdf == 4 || holdf == 44 || holdf == 94) {
				rd.globalAlpha = 0.5;
				rd.fillStyle = "#FFFFFF";
				rd.fillRect(0, 0, canw, canh);
				rd.globalAlpha = 1;
			}
		}
		if ((fr > hat) && (holdf != rmode)) {
			holdf++;
		}
		camode = 1;
		cim = 0;
		onpausefr = false;
		if (holdf == 0 || holdf == rmode) {
			fr++;
			if (fr == 430) {
				fr = 0;
				holdf = 0;
				hrewindhreplay();
				cntreps++;
			}
		} else {
			onpausefr = true;
		}
	}
	if (htyp == 3) {
		drawcs(90, "You Wasted 'em!", 0, 32, 64, 1);
		if (holdf == 13 || holdf == 16) {
			rd.globalAlpha = 0.5;
			rd.fillStyle = "#FFFFFF";
			rd.fillRect(0, 0, canw, canh);
			rd.globalAlpha = 1;
		}
		if (holdf == 0) {
			camode = 1;
			cim = 0;
		}
		if ((holdf > 0) && (holdf < 30)) {
			camode = 3;
			cim = 0;
			cim2 = hscar;
			htrns = holdf;
		}
		if (holdf == 30) {
			camode = 1;
			cim = hscar;
		}
		if ((fr > hat) && (holdf != 30)) {
			holdf++;
		}
		onpausefr = false;
		if (holdf == 0 || holdf == 30) {
			fr++;
			if (fr == 430) {
				fr = 0;
				holdf = 0;
				hrewindhreplay();
				cntreps++;
			}
		} else {
			onpausefr = true;
		}
	}
	if (htyp == 4) {
		drawcs(90, "Close Finish!", 0, 32, 64, 1);
		if (holdf == 0) {
			camode = 1;
			cim = 0;
		}
		if ((holdf > 0) && (holdf < 30)) {
			camode = 3;
			cim = 0;
			cim2 = hscar;
			htrns = holdf;
		}
		if (holdf == 30) {
			camode = 1;
			cim = hscar;
		}
		if ((holdf > 30) && (holdf < 60)) {
			camode = 3;
			cim = hscar;
			cim2 = 0;
			htrns = (holdf - 30);
		}
		if (holdf == 60) {
			camode = 1;
			cim = 0;
		}
		if ((holdf > 60) && (holdf < 90)) {
			camode = 3;
			cim = 0;
			cim2 = hscar;
			htrns = (holdf - 60);
		}
		if (holdf == 90) {
			camode = 1;
			cim = hscar;
		}
		if ((fr > 228) && (holdf < 30)) {
			holdf++;
		}
		if ((fr > 328) && (holdf < 60)) {
			holdf++;
		}
		if ((fr > 400) && (holdf < 90)) {
			holdf++;
		}
		onpausefr = false;
		if (holdf == 0 || holdf == 30 || holdf == 60 || holdf == 90) {
			fr++;
			if (fr == 430) {
				fr = 0;
				holdf = 0;
				hrewindhreplay();
				cntreps++;
			}
		} else {
			onpausefr = true;
		}
	}
	if (htyp == 5) {
		drawcs(90, "Close Finish!  Almost got it!", 0, 32, 64, 1);
		if (holdf == 0) {
			camode = 1;
			cim = 0;
		}
		if ((holdf > 0) && (holdf < 30)) {
			camode = 3;
			cim = 0;
			cim2 = hscar;
			htrns = holdf;
		}
		if (holdf == 30) {
			camode = 1;
			cim = hscar;
		}
		if ((holdf > 30) && (holdf < 60)) {
			camode = 3;
			cim = hscar;
			cim2 = 0;
			htrns = (holdf - 30);
		}
		if (holdf == 60) {
			camode = 1;
			cim = 0;
		}
		if ((holdf > 60) && (holdf < 90)) {
			camode = 3;
			cim = 0;
			cim2 = hscar;
			htrns = (holdf - 60);
		}
		if (holdf == 90) {
			camode = 1;
			cim = hscar;
		}
		if ((holdf > 90) && (holdf < 120)) {
			camode = 3;
			cim = hscar;
			cim2 = 0;
			htrns = (holdf - 90);
		}
		if (holdf == 120) {
			camode = 1;
			cim = 0;
		}
		if ((fr > 128) && (holdf < 30)) {
			holdf++;
		}
		if ((fr > 228) && (holdf < 60)) {
			holdf++;
		}
		if ((fr > 328) && (holdf < 90)) {
			holdf++;
		}
		if ((fr > 400) && (holdf < 120)) {
			holdf++;
		}
		onpausefr = false;
		if (holdf == 0 || holdf == 30 || holdf == 60 || holdf == 90 || holdf == 120) {
			fr++;
			if (fr == 430) {
				fr = 0;
				holdf = 0;
				hrewindhreplay();
				cntreps++;
			}
		} else {
			onpausefr = true;
		}
	}
	if ((cntreps == 2) && (fr == 427)) {
		iniend();
		gameState = 12;
	}
	if (enter == 1) {
		enter = 2;
		iniend();
		gameState = 12;
	}
	if (drawbutton(1, (canw - (100 * avm) - (30 * mw)), (canh - (60 * avm) - (30 * mh)), 170, 60, "#019DFF", "#01BAFF", "#004A78", "#015777", 0, "Skip ", 20, 0.7, btimg[1], 0.7, false) || ((mdown) && (cp.stage == 1) && (unlocked == 1))) {
		iniend();
		gameState = 12;
	}
	if (fr >= 428) {
		rd.globalAlpha = 0.7;
		rd.fillStyle = "#000000";
		rd.fillRect(0, 0, canw, canh);
		rd.globalAlpha = 1;
	}
}
var confr = 0;
var confl = -1;
var confg = 0;
var confc = 0;
var morgn = Math.random();
var unlcar = -1;
function iniend() {
	gameplayStop();
	fredo = 0;
	ondud = Math.floor(Math.random() * 6);
	if (ondud == 6) {
		ondud = 5;
	}
	morgn = Math.random();
	unlcar = -1;
	if ((winner) && (unlocked == cp.stage) && (ncars != 1)) {
		if (cp.stage == 2) {
			unlcar = 11;
		}
		if (cp.stage == 4) {
			unlcar = 12;
		}
		if (cp.stage == 6) {
			unlcar = 13;
		}
		if (cp.stage == 8) {
			unlcar = 14;
		}
		if (cp.stage == 10) {
			unlcar = 15;
		}
		if (cp.stage == 12) {
			unlcar = 16;
		}
		if (cp.stage == 14) {
			unlcar = 17;
		}
		if (cp.stage == 16) {
			unlcar = 18;
		}
		if (cp.stage == 17) {
			confc = 0;
			confg = 0;
			confr = 0;
			finishedGame();
		}
		if (unlcar != -1) {
			morgn = (0.4 * Math.random());
		}
	}
}
function endgame() {
	rd.clearRect(0, 0, canw, canh);
	if (fredo == 76) {
		rd.globalAlpha = 0.1;
	}
	rd.save();
	rd.rotate((-15 + (morgn * 25)) * (Math.PI / 180));
	rd.drawImage(insano[ondud], ((110 * morgn) - 60), (200 * mh), (274 * avm), (341 * avm));
	rd.letterSpacing = "1px";
	rd.font = "" + (40 * (mh + mw)) + "px adventure";
	rd.textAlign = "left";
	rd.textBaseline = "middle";
	rd.strokeStyle = "#0A3C00";
	rd.lineWidth = (10 * avm);
	rd.strokeText("MADNESS!", (((110 * morgn) - 60) + (274 * avm)), ((200 * mh) + (170 * avm)));
	rd.fillStyle = "#FEA700";
	rd.fillText("MADNESS!", (((110 * morgn) - 60) + (274 * avm)), ((200 * mh) + (170 * avm)));
	rd.restore();
	rd.globalAlpha = 1;
	if (fredo != 76) {
		var r = Math.floor(128 - (128 * snap[0]));
		if (r > 255) {
			r = 255;
		}
		if (r < 0) {
			r = 0;
		}
		var g = Math.floor(128 - (128 * snap[1]));
		if (g > 255) {
			g = 255;
		}
		if (g < 0) {
			g = 0;
		}
		var b = Math.floor(128 - (128 * snap[2]));
		if (b > 255) {
			b = 255;
		}
		if (b < 0) {
			b = 0;
		}
		var hsl = rgbToHsl(r, g, b);
		var rgb = hslToRgb(hsl[0], 0.4, 0.1);
		rd.fillStyle = "rgb(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ")";
		var alpb = (fredo / 50);
		if (alpb > 0.9) {
			alpb = 0.9;
		}
		rd.globalAlpha = alpb;
		rd.fillRect(0, 0, canw, canh);
		rd.globalAlpha = 1;
	}
	if (noEndScreenFade) fredo = 50;
	if (fredo >= 50) {
		var contxt = "Congratulations!";
		if (!winner) {
			contxt = "Game Over";
		}
		rd.letterSpacing = "1px";
		rd.font = "" + (30 * (mh + mw)) + "px adventure";
		rd.textAlign = "center";
		rd.textBaseline = "middle";
		rd.strokeStyle = "#783800";
		rd.lineWidth = (10 * avm);
		rd.strokeText(contxt, (640 * mw), (100 * mh));
		var grd = rd.createLinearGradient((640 * mw), (70 * mh), (640 * mw), (130 * mh));
		grd.addColorStop(0, "#FF5B01");
		grd.addColorStop(1, "#FF9601");
		rd.fillStyle = grd;
		rd.fillText(contxt, (640 * mw), (100 * mh));
		rd.globalAlpha = 0.7;
		rd.letterSpacing = "1px";
		rd.font = "" + (18 * (mh + mw)) + "px adventure";
		rd.fillStyle = "#FFA627";
		if (winner) {
			rd.fillText("You won at stage " + cp.stage + "", (640 * mw), (190 * mh));
		} else {
			rd.fillText("You lost at stage " + cp.stage + "", (640 * mw), (190 * mh));
		}
		rd.fillStyle = "#FF5B01";
		rd.fillText(cp.name, (640 * mw), (240 * mh));
		rd.globalAlpha = 1;
		if ((winner) && (unlocked == cp.stage) && (ncars != 1)) {
			rd.letterSpacing = "1px";
			rd.font = "" + (20 * (mh + mw)) + "px adventure";
			rd.fillStyle = "#94CA00";
			if (aflk) {
				rd.fillStyle = "#BCFA00";
				aflk = false;
			} else {
				aflk = true;
			}
			if (cp.stage != 17) {
				var andcar = "";
				if (unlcar != -1) {
					andcar = " and " + carDefinition.names[unlcar] + "";
				}
				rd.fillText("Stage " + (cp.stage + 1) + "" + andcar + " is now unlocked!", (640 * mw), (340 * mh));
			} else {
				rd.fillText("Wooohooo you finished the game!", (640 * mw), (340 * mh));
				rd.fillText("You're Awesome! You're truly a MAD DRIVER!", (640 * mw), (410 * mh));
				if (confc < 20) {
					if (confg == 0) {
						if (Math.floor(confr) <= 28) {
							rd.drawImage(confe[Math.floor(confr)], (confl * 170 * mw), 0, (1280 * mw), (720 * mh));
							confr += 0.5;
						} else {
							confg = 30;
							confr = 0;
							if (confl == 1) {
								confl = -1;
							} else {
								confl = 1;
							}
							confc++;
						}
					} else {
						confg--;
					}
				}
			}
		}
		if (ncars == 1) {
			rd.letterSpacing = "1px";
			rd.font = "" + (20 * (mh + mw)) + "px adventure";
			rd.fillStyle = "#94CA00";
			rd.fillText("Practice game finished", (640 * mw), (340 * mh));
		}
		if (enter == 1) {
			stopstagetrack();
			oldafteradend();
			enter = 2;
		}
		if (drawbutton(7, (640 * mw), (canh - (60 * avm) - (40 * mh)), 250, 60, "#FF1301", "#FF8A01", "#780800", "#784100", 0, "Continue ", 20, 0.8, btimg[1], 0.8, false)) {
			stopstagetrack();
			oldafteradend();
		}
	} else {
		fredo++;
		if (fredo == 50) {
			for (var c = 0; c < ncars; c++) {
				fixcar(c);
			}
			if (unlcar != -1) {
				fredo = 76;
				colorbgstforend();
				updateframe = true;
				
				carmy = -20;
				carup = 0;
				carms = 100;
				sel[0] = unlcar;
			}
		}
	}
}
function oldafteradend() {
	for (var c = 0; c < ncars; c++) fixcar(c);
	if ((winner) && (unlocked == cp.stage) && (ncars != 1)) {
		if (cp.stage != 17) {
			unlocked++;
			cp.stage = unlocked;
			saveInfo("unlocked", unlocked);
		} else {
			cp.stage = Math.floor(3 + (Math.random() * 13));
		}
	}
	fredo = 0;
	onskip = true;
	gameState = 1;
}
function drawcarselect() {
	rd.clearRect(0, 0, canw, canh);
	var lefy = ((canw - (1380 * mh)) / 2);
	var rigy = (lefy + (1380 * mh));
	if (lefy < 0) {
		lefy = 0;
		rigy = canw;
	}
	rd.letterSpacing = "1px";
	rd.font = "" + (16 * (mh + mw)) + "px adventure";
	rd.textAlign = "center";
	rd.textBaseline = "middle";
	rd.strokeStyle = "#0C0959";
	rd.lineWidth = (10 * avm);
	rd.strokeText("Select your Car", (640 * mw), (25 * mh));
	rd.fillStyle = "#8665FF";
	rd.fillText("Select your Car", (640 * mw), (25 * mh));
	if (flyout == 0) {
		rd.letterSpacing = "1px";
		rd.font = "" + (20 * (mh + mw)) + "px adventure";
		rd.textAlign = "center";
		rd.textBaseline = "middle";
		rd.strokeStyle = "#001A78";
		rd.lineWidth = (10 * avm);
		rd.strokeText(carDefinition.names[sel[0]], (640 * mw), (100 * mh));
		rd.fillStyle = "#C1EEFF";
		rd.fillText(carDefinition.names[sel[0]], (640 * mw), (100 * mh));
		
		if (carDefinition.author?.[sel[0]]) {
			rd.letterSpacing = "1px";
			rd.font = "" + (11 * (mh + mw)) + "px verd";
			rd.textAlign = "center";
			rd.textBaseline = "middle";
			rd.lineWidth = (4 * avm);
			rd.strokeStyle = "#000000";
			rd.strokeText("Creator: " + carDefinition.author[sel[0]], (640 * mw), (135 * mh));
			rd.fillStyle = "#00A0ff";
			rd.fillText("Creator: " + carDefinition.author[sel[0]], (640 * mw), (135 * mh));
		}
		
		if (u[0].right) {
			if (sel[0] != 18) {
				nextc = 1;
				flyout = 2;
			}
			u[0].right = false;
		}
		if (u[0].left) {
			if (sel[0] != 0) {
				nextc = -1;
				flyout = 2;
			}
			u[0].left = false;
		}
		if (sel[0] != 0) {
			if (drawbutton(1, (lefy + (120 * avm)), (430 * mh), 140, 47, "#313100", "#313100", "#737329", "#000000", 3, " Prev", 15, 0.9, btimg[3], 0.9, false, "classic", 1, true, "#FFBD10")) {
				nextc = -1;
				flyout = 2;
			}
		}
		if (sel[0] != 18) {
			if (drawbutton(2, (rigy - (120 * avm)), (430 * mh), 140, 47, "#FF1301", "#FF8A01", "#780800", "#784100", 0, "Next ", 15, 0.9, btimg[2], 0.9, false, "classic")) {
				nextc = 1;
				flyout = 2;
			}
		}
		var carIsLockedToStage = 0;
		/*if ((sel[0] >= 7) && (sel[0] <= 10)) { //cars 7 to 10 aka tractor, kat, ice cream, drifter
			if (rewlocked[(sel[0] - 7)]) { //why make others' computers even process this slop afterall??
				carIsLockedToStage = -1;
			}
		}*/
		if ((sel[0] >= 11) && (unlocked <= ((sel[0] - 10) * 2))) {
			carIsLockedToStage = ((sel[0] - 10) * 2);
		}
		
		if (carIsLockedToStage <= 0) {
			rd.letterSpacing = "1px";
			rd.font = "" + (11 * (mh + mw)) + "px adventure";
			rd.textAlign = "right";
			rd.textBaseline = "middle";
			rd.strokeStyle = "#00284A";
			rd.lineWidth = (6 * avm);
			rd.strokeText("Top Speed", (lefy + (180 * avm)), (550 * mh));
			rd.fillStyle = "#A3D5FF";
			rd.fillText("Top Speed", (lefy + (180 * avm)), (550 * mh));
			var perci = ((carDefinition.swits[sel[0]][2] - 22) / 9);
			if (perci < 0.2) {
				perci = 0.2;
			}
			drawcoolrect((lefy + (300 * avm)), ((550 * mh) - (7 * avm)), 200, 20, "#FF1301", "#FFBA01", "#29C2F0", perci);
			rd.strokeStyle = "#00284A";
			rd.lineWidth = (6 * avm);
			rd.strokeText("Acceleration", (lefy + (180 * avm)), ((550 * mh) + (40 * avm)));
			rd.fillStyle = "#A3D5FF";
			rd.fillText("Acceleration", (lefy + (180 * avm)), ((550 * mh) + (40 * avm)));
			perci = ((carDefinition.acelf[sel[0]][1] * carDefinition.acelf[sel[0]][0] * carDefinition.acelf[sel[0]][2] * carDefinition.grip[sel[0]]) / 0.77);
			if (perci > 1) {
				perci = 1;
			}
			drawcoolrect((lefy + (300 * avm)), ((550 * mh) - (7 * avm) + (40 * avm)), 200, 20, "#FF1301", "#FFBA01", "#29C2F0", perci);
			rd.strokeStyle = "#00284A";
			rd.lineWidth = (6 * avm);
			rd.strokeText("Handling", (lefy + (180 * avm)), ((550 * mh) + (80 * avm)));
			rd.fillStyle = "#A3D5FF";
			rd.fillText("Handling", (lefy + (180 * avm)), ((550 * mh) + (80 * avm)));
			perci = carDefinition.dishandle[sel[0]];
			drawcoolrect((lefy + (300 * avm)), ((550 * mh) - (7 * avm) + (80 * avm)), 200, 20, "#FF1301", "#FFBA01", "#29C2F0", perci);
			rd.strokeStyle = "#00284A";
			rd.lineWidth = (6 * avm);
			rd.strokeText("Stunts", (rigy - (290 * avm)), (550 * mh));
			rd.fillStyle = "#A3D5FF";
			rd.fillText("Stunts", (rigy - (290 * avm)), (550 * mh));
			perci = (((carDefinition.airc[sel[0]] * 10 * carDefinition.airs[sel[0]] * carDefinition.bounce[sel[0]]) + 28) / 139);
			if (perci > 1) {
				perci = 1;
			}
			drawcoolrect((rigy - (170 * avm)), ((550 * mh) - (7 * avm)), 200, 20, "#FF1301", "#FFBA01", "#29C2F0", perci);
			rd.strokeStyle = "#00284A";
			rd.lineWidth = (6 * avm);
			rd.strokeText("Strength", (rigy - (290 * avm)), ((550 * mh) + (40 * avm)));
			rd.fillStyle = "#A3D5FF";
			rd.fillText("Strength", (rigy - (290 * avm)), ((550 * mh) + (40 * avm)));
			perci = ((carDefinition.moment[sel[0]] + 0.5) / 2.6);
			if (perci > 1) {
				perci = 1;
			}
			drawcoolrect((rigy - (170 * avm)), ((550 * mh) - (7 * avm) + (40 * avm)), 200, 20, "#FF1301", "#FFBA01", "#29C2F0", perci);
			rd.strokeStyle = "#00284A";
			rd.lineWidth = (6 * avm);
			rd.strokeText("Endurance", (rigy - (290 * avm)), ((550 * mh) + (80 * avm)));
			rd.fillStyle = "#A3D5FF";
			rd.fillText("Endurance", (rigy - (290 * avm)), ((550 * mh) + (80 * avm)));
			perci = carDefinition.outdam[sel[0]];
			drawcoolrect((rigy - (170 * avm)), ((550 * mh) - (7 * avm) + (80 * avm)), 200, 20, "#FF1301", "#FFBA01", "#29C2F0", perci);
		} else {
			rd.letterSpacing = "1px";
			rd.font = "" + (17 * (mh + mw)) + "px adventure";
			rd.textAlign = "center";
			rd.textBaseline = "middle";
			rd.strokeStyle = "#00284A";
			rd.lineWidth = (10 * avm);
			rd.strokeText("This car unlocks when  stage " + carIsLockedToStage + "  is completed!", (640 * mw), (550 * mh));
			rd.fillStyle = "#A3D5FF";
			rd.fillText("This car unlocks when  stage " + carIsLockedToStage + "  is completed!", (640 * mw), (550 * mh));
		}
		if (carIsLockedToStage) {
			var xp = [((640 * mw) - (300 * mh) - (3 * mh)), ((640 * mw) - (300 * mh) - (3 * mh)), ((640 * mw) - (120 * mh) - (3 * mh)), ((640 * mw) - (120 * mh) - (3 * mh))];
			var yp = [(564 * mh), ((560 * mh) + (108 * mh)), ((600 * mh) + (108 * mh)), (604 * mh)];
			rd.fillStyle = "#21AEFF";
			rd.globalAlpha = 0.5;
			fillPolygon(xp, yp, 4);
			rd.globalAlpha = 1;
			rd.strokeStyle = "#002748";
			rd.lineWidth = (2 * mh);
			drawPolygon(xp, yp, 4);
			var xp = [((640 * mw) + (120 * mh) - (3 * mh)), ((640 * mw) + (120 * mh) - (3 * mh)), ((640 * mw) - (120 * mh) - (3 * mh)), ((640 * mw) - (120 * mh) - (3 * mh))];
			var yp = [(604 * mh), ((600 * mh) + (108 * mh)), ((600 * mh) + (108 * mh)), (604 * mh)];
			rd.fillStyle = "#21AEFF";
			rd.globalAlpha = 0.5;
			fillPolygon(xp, yp, 4);
			rd.globalAlpha = 1;
			rd.strokeStyle = "#002748";
			rd.lineWidth = (2 * mh);
			drawPolygon(xp, yp, 4);
			var xp = [((640 * mw) + (300 * mh) - (3 * mh)), ((640 * mw) + (300 * mh) - (3 * mh)), ((640 * mw) + (120 * mh) - (3 * mh)), ((640 * mw) + (120 * mh) - (3 * mh))];
			var yp = [(564 * mh), ((560 * mh) + (108 * mh)), ((600 * mh) + (108 * mh)), (604 * mh)];
			rd.fillStyle = "#21AEFF";
			rd.globalAlpha = 0.5;
			fillPolygon(xp, yp, 4);
			rd.globalAlpha = 1;
			rd.strokeStyle = "#002748";
			rd.lineWidth = (2 * mh);
			drawPolygon(xp, yp, 4);
			rd.drawImage(lbar, ((640 * mw) - (300 * mh) - (3 * mh)), (560 * mh), (6 * mh), (111 * mh));
			rd.drawImage(lbar, ((640 * mw) - (120 * mh) - (3 * mh)), (600 * mh), (6 * mh), (111 * mh));
			rd.drawImage(rbar, ((640 * mw) + (120 * mh) - (3 * mh)), (600 * mh), (6 * mh), (111 * mh));
			rd.drawImage(rbar, ((640 * mw) + (300 * mh) - (3 * mh)), (560 * mh), (6 * mh), (111 * mh));
			/*if (carIsLockedToStage == -1) {
				rd.drawImage(rewd, ((640 * mw) - (43.5 * mh)), (627 * mh), (87 * mh), (56 * mh));
			} else {*/
				rd.drawImage(lckd, ((640 * mw) - (29 * mh)), (619 * mh), (58 * mh), (72 * mh));
			//}
		}
		if (carIsLockedToStage <= 0) {
			/*if (carIsLockedToStage != -1) {*/ //(640 * mw), ((95 * mh) + (35 * avm))
				if (drawbutton(3, (640 * mw), ((720 * mh) - (100 * avm)), 250, 70, "#FF1301", "#FF8A01", "#780800", "#784100", 0, "Stages ", 25, 0.9, btimg[1], 0.9, true)) {
					saveInfo("carsel", sel[0]);
					stageloadtyp = 0;
					stageload = -1;
					gameState = 3;
				}
				if (enter == 1) {
					saveInfo("carsel", sel[0]);
					stageloadtyp = 0;
					stageload = -1;
					gameState = 3;
					enter = 2;
				}
		}
	}
	if (!flwg) {
		flw -= 0.03;
		if (flw < 0.5) {
			flw = 0.5;
			flwg = true;
		}
	} else {
		flw += 0.03;
		if (flw > 2) {
			flw = 2;
			flwg = false;
		}
	}
	if (!flhg) {
		flh -= 0.5;
		if (flh < 0.1) {
			flh = 0.1;
			flhg = true;
		}
	} else {
		flh += 0.5;
		if (flh > 2) {
			flh = 2;
			flhg = false;
		}
	}
	musictog();
}
function unlockrewcar() { //this function shouldnt ever be triggered...
	playMainMenuMusic();
	rewlocked[(sel[0] - 7)] = 0;
	saveInfo("rewlocked" + (sel[0] - 7) + "", rewlocked[(sel[0] - 7)]);
	saveInfo("carsel", sel[0]);
	stageloadtyp = 0;
	stageload = -1;
	gameState = 3;
}
function failedrewcar() {
	playMainMenuMusic();
	gameState = 2;
	
}
var alipha = 0;
var bgsload = null;
var stageloadtyp = 0;
function stageloading() {
	rd.clearRect(0, 0, canw, canh);
	if ((stageload == 0) && (updateframe || stageloadtyp == 2)) {
		stageload = 0;
		loadstage();
		if (!engload[sel[0]]) {
			loadeng(sel[0]);
		}
	}
	if (stageload == -1) {
		alipha = 0.2;
		stageload = 0;
	}
	if (stageloadtyp == 0) {
		rd.globalAlpha = alipha;
		rd.fillStyle = "#9FD3FF";
		rd.fillRect(0, 0, canw, canh);
		rd.globalAlpha = 1;
		alipha += 0.02;
		if (alipha > 0.4) {
			alipha = 0.4;
		}
		rd.letterSpacing = "1px";
		rd.font = "" + (20 * (mh + mw)) + "px adventure";
		rd.textAlign = "center";
		rd.textBaseline = "middle";
		rd.strokeStyle = "#2D9FFF";
		rd.lineWidth = (10 * avm);
		rd.strokeText("Loading Stage " + cp.stage + "", (640 * mw), (330 * mh));
		rd.fillStyle = "#C1E3FF";
		rd.fillText("Loading Stage " + cp.stage + "", (640 * mw), (330 * mh));
	}
	if (stageloadtyp == 1) {
		rd.drawImage(bgsload, 0, 0);
	}
	if (stageloadtyp == 2) {
		rd.fillStyle = "#15190D";
		rd.fillRect(0, 0, canw, canh);
		rd.font = "18px adventure";
		rd.letterSpacing = "1px";
		rd.fillStyle = "#6DCA00";
		rd.font = "" + (30 * avm) + "px adventure";
		rd.textBaseline = "middle";
		rd.letterSpacing = "1px";
		rd.textAlign = "center";
		rd.fillText("Loading stage 1", (640 * mw), (250 * mh));
	}
	if (stageload == 2) {
		if (stageloadtyp != 2) {
			flkun = 0;
			flkpl = 0;
			hit = 4500;
			colorbgst();
			createbordo();
			ontip = false;
			if (hastip) {
				dudo = 0;
				ondud = 0;
			}
			gameState = 4;
			
		} else {
			gotGamepads();
			
			gameplayStart();
			pauseMainMenuMusic();
			playStageMusic();
			gameState = 7;
		}
	}
}
var ontip = false;
var xsp = [];
var ysp = [];
var flkun = 0;
var flkpl = 0;
function drawstageselect() {
	rd.clearRect(0, 0, canw, canh);
	if ((flkun) && (!ontip)) {
		rd.globalAlpha = 0.5;
		rd.fillStyle = "#9FD3FF";
		rd.fillRect(0, 0, canw, canh);
		rd.globalAlpha = 1;
		if (stageload != -1) {
			rd.letterSpacing = "1px";
			rd.font = "" + (22 * (mh + mw)) + "px adventure";
			rd.textAlign = "center";
			rd.textBaseline = "middle";
			rd.fillStyle = "#00284A";
			rd.fillText("Stage Locked", (640 * mw), (380 * mh));
			if (aflk || flkun > 10) {
				rd.drawImage(lckd, ((640 * mw) - (29 * mh)), (250 * mh), (58 * mh), (72 * mh));
			}
			if (aflk) {
				aflk = false;
			} else {
				aflk = true;
			}
			flkun++;
			if (flkun == 30) {
				flkun = 0;
				aflk = false;
			}
		} else {
			rd.letterSpacing = "1px";
			rd.font = "" + (22 * (mh + mw)) + "px adventure";
			rd.textAlign = "center";
			rd.textBaseline = "middle";
			rd.fillStyle = "#00284A";
			rd.fillText("Loading Stage " + cp.stage + "", (640 * mw), (330 * mh));
		}
	}
	if (!ontip) {
		if ((hastip) && (!flkun)) {
			if (aflk) {
				aflk = false;
			} else {
				aflk = true;
			}
			if (dudo > 50) {
				if (aflk) {
					ondud = Math.floor(Math.random() * 6);
					if (ondud == 6) {
						ondud = 5;
					}
				}
			}
			dudo++;
			if (dudo >= 67) {
				dudo = 0;
			}
			rd.globalAlpha = 0.6;
			rd.drawImage(insano[ondud], (70 * mw), ((720 * mh) - (222 * avm)), (274 * avm * 0.8), (341 * avm * 0.8));
			rd.globalAlpha = 1;
			rd.globalAlpha = 0.5;
			rd.fillStyle = "#FFFFFF";
			floatythink(((70 * mw) + (207 * avm)), ((720 * mh) - (115 * avm)), (30 * avm), (30 * avm), (10 * avm));
			floatythink(((70 * mw) + (247 * avm)), ((720 * mh) - (170 * avm)), (225 * avm), (90 * avm), (20 * avm));
			rd.globalAlpha = 1;
		}
	}
	var r = Math.floor(128 - (128 * snap[0]));
	if (r > 255) {
		r = 255;
	}
	if (r < 0) {
		r = 0;
	}
	var g = Math.floor(128 - (128 * snap[1]));
	if (g > 255) {
		g = 255;
	}
	if (g < 0) {
		g = 0;
	}
	var b = Math.floor(128 - (128 * snap[2]));
	if (b > 255) {
		b = 255;
	}
	if (b < 0) {
		b = 0;
	}
	var hsl = rgbToHsl(r, g, b);
	var rgb = hslToRgb(hsl[0], 1, 0.3);
	rd.strokeStyle = "rgb(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ")";
	rd.lineWidth = (10 * avm);
	spdPolygon(xsp, ysp, 50);
	rgb = hslToRgb(hsl[0], 1, 0.4);
	rd.fillStyle = "rgb(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ")";
	spPolygon(0, 0, xsp, ysp, 0, 17, 1280, 0);
	spPolygon(1280, 0, xsp, ysp, 16, 26, 1280, 720);
	spPolygon(1280, 720, xsp, ysp, 25, 42, 0, 720);
	spPolygon(0, 720, xsp, ysp, 41, 51, 0, 0);
	if (!flkun) {
		rd.letterSpacing = "1px";
		rd.font = "" + (20 * (mh + mw)) + "px adventure";
		rd.textAlign = "center";
		rd.textBaseline = "middle";
		rgb = hslToRgb(hsl[0], 1, 0.3);
		rd.strokeStyle = "rgb(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ")";
		rd.lineWidth = (10 * avm);
		rd.strokeText(cp.name, (640 * mw), (200 * mh));
		rgb = hslToRgb(hsl[0] + 0.05, 1, 0.9);
		rd.fillStyle = "rgb(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ")";
		rd.fillText(cp.name, (640 * mw), (200 * mh));
		if ((cp.stage == 16) && (!ontip)) {
			rd.letterSpacing = "0px";
			rd.font = "" + (12 * (mh + mw)) + "px verd";
			rd.textBaseline = "middle";
			rd.textAlign = "center";
			rgb = hslToRgb(hsl[0], 1, 0.3);
			rd.fillStyle = "rgb(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ")";
			rd.fillText("( Guidance arrow is disabled in this stage... )", (640 * mw), (260 * mh));
		}
		rd.letterSpacing = "1px";
		rd.font = "" + (22 * (mh + mw)) + "px adventure";
		rd.textAlign = "center";
		rd.textBaseline = "middle";
		rd.lineWidth = (10 * avm);
		if (cp.stage != 17) {
			rd.strokeText("Stage " + cp.stage, (640 * mw), (120 * mh));
		} else {
			rd.strokeText("Final Stage", (640 * mw), (120 * mh));
		}
		rgb = hslToRgb(hsl[0] - 0.05, 1, 0.6);
		rd.fillStyle = "rgb(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ")";
		if (cp.stage != 17) {
			rd.fillText("Stage " + cp.stage, (640 * mw), (120 * mh));
		} else {
			rd.fillText("Final Stage", (640 * mw), (120 * mh));
			loadconfe();
		}
		if (!isphone) {
			rd.fillText("Press SHIFT + ENTER for practice game", (640 * mw), (700 * mh));
		}
		if (!ontip) {
			rgb = hslToRgb((hsl[0] - 0.05), 1, 0.5);
			var rgb2 = hslToRgb((hsl[0] + 0.05), 1, 0.6);
			var rgb3 = hslToRgb((hsl[0] - 0.05), 1, 0.2);
			var rgb4 = hslToRgb((hsl[0] + 0.05), 1, 0.2);
			if (u[0].right) {
				clearCustomStageData();
				if (cp.stage < 17) {
					if (cp.stage != unlocked) {
						cp.stage++;
						stageload = -1;
						flkun = 1;
					} else {
						flkun = 1;
					}
				} else {
					cp.stage = 1;
					stageload = -1;
					flkun = 1;
				}
				u[0].right = false;
			}
			if (u[0].left) {
				clearCustomStageData();
				if (cp.stage > 1) {
					cp.stage--;
					stageload = -1;
					flkun = 1;
				} else {
					cp.stage = 17;
					if (cp.stage != unlocked) {
						flkun = 1;
						cp.stage = unlocked;
						stageload = -1;
					} else {
						cp.stage = 17;
						stageload = -1;
						flkun = 1;
					}
				}
				u[0].left = false;
			}
			if ((drawbutton(9, (210 * avm), (130 * mh), 220, 56, "rgb(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ")", "rgb(" + rgb2[0] + "," + rgb2[1] + "," + rgb2[2] + ")", "rgb(" + rgb3[0] + "," + rgb3[1] + "," + rgb3[2] + ")", "rgb(" + rgb4[0] + "," + rgb4[1] + "," + rgb4[2] + ")", 3, " Car Select", 15, 0.7, btimg[5], 0.7, false)) || (escape)) {
				clearCustomStageData();
				GoBackVarFix();
			}
			if (cp.stage > 1) {
				if (drawbutton(3, (190 * avm), (360 * mh), 140, 47, "rgb(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ")", "rgb(" + rgb2[0] + "," + rgb2[1] + "," + rgb2[2] + ")", "rgb(" + rgb3[0] + "," + rgb3[1] + "," + rgb3[2] + ")", "rgb(" + rgb4[0] + "," + rgb4[1] + "," + rgb4[2] + ")", 3, " Prev", 15, 0.9, btimg[3], 0.9, false, "classic")) {
					clearCustomStageData();
					cp.stage--;
					stageload = -1;
					flkun = 1;
				}
			}
			if (cp.stage < 17) {
				if (drawbutton(2, (canw - (190 * avm)), (360 * mh), 140, 47, "rgb(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ")", "rgb(" + rgb2[0] + "," + rgb2[1] + "," + rgb2[2] + ")", "rgb(" + rgb3[0] + "," + rgb3[1] + "," + rgb3[2] + ")", "rgb(" + rgb4[0] + "," + rgb4[1] + "," + rgb4[2] + ")", 0, "Next ", 15, 0.9, btimg[2], 0.9, false, "classic")) {
					clearCustomStageData();
					if (cp.stage != unlocked) {
						cp.stage++;
						stageload = -1;
						flkun = 1;
					} else {
						flkun = 1;
					}
				}
			}
			if (!flkun) {
				if (hastip) {
						if (drawbutton(6, ((70 * mw) + (357 * avm)), ((720 * mh) - (157 * avm)), 120, 60, "rgb(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ")", "rgb(" + rgb2[0] + "," + rgb2[1] + "," + rgb2[2] + ")", "rgb(" + rgb3[0] + "," + rgb3[1] + "," + rgb3[2] + ")", "rgb(" + rgb4[0] + "," + rgb4[1] + "," + rgb4[2] + ")", 1, "TIP ", 22, 0.9, null, 0, false)) {
							ontip = true;
							dudo = 0;
					}
				}
			if ((drawbutton(8, (canw - (510 * avm)), ((720 * mh) - (180 * avm)), 220, 60, "rgb(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ")", "rgb(" + rgb2[0] + "," + rgb2[1] + "," + rgb2[2] + ")", "rgb(" + rgb3[0] + "," + rgb3[1] + "," + rgb3[2] + ")", "rgb(" + rgb4[0] + "," + rgb4[1] + "," + rgb4[2] + ")", 1, "Practice ", 22, 0.9, null, 0, false)) || ((shift) && (enter))) {
					setworld(snap, fogc, lvx, lvy, lvz, fogdist);
					gameplayStart();
					pauseMainMenuMusic();
					playStageMusic();
					ncars = 1;
					gameState = 7;
				}
			}
			if (flkpl > 30) {
				r = Math.floor(128 + (128 * snap[0]));
				if (r > 255) {
					r = 255;
				}
				if (r < 0) {
					r = 0;
				}
				g = Math.floor(128 + (128 * snap[1]));
				if (g > 255) {
					g = 255;
				}
				if (g < 0) {
					g = 0;
				}
				b = Math.floor(128 + (128 * snap[2]));
				if (b > 255) {
					b = 255;
				}
				if (b < 0) {
					b = 0;
				}
				hsl = rgbToHsl(r, g, b);
			}
			flkpl++;
			if (flkpl == 40) {
				flkpl = 0;
			}
			rgb = hslToRgb((hsl[0] - 0.05), 1, 0.5);
			rgb2 = hslToRgb((hsl[0] + 0.05), 1, 0.6);
			rgb3 = hslToRgb((hsl[0] - 0.05), 1, 0.2);
			rgb4 = hslToRgb((hsl[0] + 0.05), 1, 0.2);
			if (drawbutton(1, (canw - (220 * avm)), ((720 * mh) - (190 * avm)), 200, 70, "rgb(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ")", "rgb(" + rgb2[0] + "," + rgb2[1] + "," + rgb2[2] + ")", "rgb(" + rgb3[0] + "," + rgb3[1] + "," + rgb3[2] + ")", "rgb(" + rgb4[0] + "," + rgb4[1] + "," + rgb4[2] + ")", 0, "PLAY ", 25, 0.9, btimg[1], 0.9, true)) {
				setworld(snap, fogc, lvx, lvy, lvz, fogdist);
				gameplayStart();
				pauseMainMenuMusic();
				playStageMusic();
				gameState = 7;
			}
			if (enter == 1) {
				setworld(snap, fogc, lvx, lvy, lvz, fogdist);
				gameplayStart();
				pauseMainMenuMusic();
				playStageMusic();
				gameState = 7;
				enter = 2;
			}
			if (!flwg) {
				flw -= 0.03;
				if (flw < 0.5) {
					flw = 0.5;
					flwg = true;
				}
			} else {
				flw += 0.03;
				if (flw > 2) {
					flw = 2;
					flwg = false;
				}
			}
			if (!flhg) {
				flh -= 0.5;
				if (flh < 0.1) {
					flh = 0.1;
					flhg = true;
				}
			} else {
				flh += 0.5;
				if (flh > 2) {
					flh = 2;
					flhg = false;
				}
			}
		} else {
			var fm = mw;
			if ((mw / mh) > 1.2) {
				fm *= (1.2 / (mw / mh));
			}
			var topo = (260 * mh);
			if (aflk) {
				aflk = false;
			} else {
				aflk = true;
			}
			if (dudo < 200) {
				if (aflk) {
					ondud = Math.floor(Math.random() * 6);
					if (ondud == 6) {
						ondud = 5;
					}
				}
				dudo++;
			} else {
				ondud = 2;
			}
			rd.drawImage(insano[ondud], (10 * fm), topo, (274 * fm * 0.7), (341 * fm * 0.7));
			rd.fillStyle = "#FFFFFF";
			rd.globalAlpha = 0.6;
			floatytalk((200 * fm), topo, (990 * fm), (300 * fm), (20 * fm));
			rd.globalAlpha = 1;
			rd.letterSpacing = "0px";
			rd.font = "" + (30 * fm) + "px verd";
			rd.textBaseline = "middle";
			rd.textAlign = "left";
			rd.fillStyle = "#002748";
			for (var i = 0; i < hastip; i++) {
				rd.fillText(tip[i], ((200 * fm) + (20 * fm)), (topo + ((36 + (50 * i)) * fm)));
			}
			rgb = hslToRgb((hsl[0] - 0.05), 1, 0.5);
			var rgb2 = hslToRgb((hsl[0] + 0.05), 1, 0.6);
			var rgb3 = hslToRgb((hsl[0] - 0.05), 1, 0.2);
			var rgb4 = hslToRgb((hsl[0] + 0.05), 1, 0.2);
			if (drawbutton(6, ((1140 * fm) - (80 * avm)), (topo + (210 * fm)), 160, 60, "rgb(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ")", "rgb(" + rgb2[0] + "," + rgb2[1] + "," + rgb2[2] + ")", "rgb(" + rgb3[0] + "," + rgb3[1] + "," + rgb3[2] + ")", "rgb(" + rgb4[0] + "," + rgb4[1] + "," + rgb4[2] + ")", 0, "Okay ", 21, 0.9, btimg[1], 0.9, false)) {
				ontip = false;
				dudo = 0;
			}
		}
	} else {
		if (stageload == -1) {
			bgsload = new Image();
			bgsload.src = canvas2D.toDataURL("image/png");
			stageloadtyp = 1;
			gameState = 3;
		}
	}
	musictog();
}
function tipunlocked() {
	//playMainMenuMusic();
	//tiplocked = cp.stage;
	ontip = true;
	dudo = 0;
	gameState = 4;
	
}
function tipunlockedfailed() {
	playMainMenuMusic();
	gameState = 4;
	
}
function spPolygon(stx, sty, xd, yd, fm, to, enx, eny) {
	rd.beginPath();
	rd.moveTo((stx * mw), (sty * mh));
	for (var i = fm; i < to; i++) {
		rd.lineTo((xd[i] * mw), (yd[i] * mh));
	}
	rd.lineTo((enx * mw), (eny * mh));
	rd.closePath();
	rd.fill();
}
function spdPolygon(xd, yd, nd) {
	rd.beginPath();
	rd.moveTo((xd[0] * mw), (yd[0] * mh));
	for (var i = 1; i < nd; i++) {
		rd.lineTo((xd[i] * mw), (yd[i] * mh));
	}
	rd.closePath();
	rd.stroke();
}
function musictog() {
	onycl = oncla(4, (canw - (62 * avm)), (4 * avm), (58 * avm), (42 * avm));
	if (onycl == 1) {
		rd.globalAlpha = 0.7;
	}
	if (onycl == 2) {
		if (!mutemusic) {
			mutemusic = true;
		} else {
			mutemusic = false;
		}
		if (mutestart) {
			mutestart = false;
		}
	}
	if (!mutemusic) {
		onycl = 4;
	} else {
		onycl = 5;
	}
	rd.drawImage(muimg[onycl], (canw - (62 * avm)), (4 * avm), (58 * avm), (42 * avm));
	rd.globalAlpha = 1;
}
function drawloading() {
	rd.fillStyle = "#15190D";
	rd.fillRect(0, 0, canw, canh);
	var perc = (dataload / datacnt);
	if (perc > 1) {
		perc = 1;
	}
	if (perc < 0.076) {
		perc = 0.076;
	}
	rd.lineWidth = (4 * avm);
	drawcoolrect((640 * mw), (320 * mh), 300, 30, "#FF3D01", "#FFB401", "#6DCA00", perc, "rectangle");
	rd.font = "18px adventure";
	rd.letterSpacing = "1px";
	rd.fillStyle = "#15190D";
	if (rd.measureText("crazy game").width > 102) {
		rd.fillStyle = "#6DCA00";
	}
	rd.font = "" + (30 * avm) + "px adventure";
	rd.textBaseline = "middle";
	rd.letterSpacing = "1px";
	rd.textAlign = "center";
	rd.fillText("Crazy? I was crazy once... They put me in your walls!!!!", (640 * mw), (250 * mh));
	rd.fillText("[Remember to clear your cache after updates!]", (640 * mw), (380 * mh));
	rd.font = "" + (30 * avm) + "px verd";
	rd.textBaseline = "middle";
	rd.letterSpacing = "0px";
	rd.textAlign = "center";
	rd.fillStyle = "#15190D";
	rd.fillText("LOADING", (640 * mw), (600 * mh));
}
function arrow(pnt, misdcp, pntcar) {
	var xp = [];
	var yp = [];
	var zp = [];
	var cx = 0;
	var cy = -315;
	var cz = 700;
	for (var i = 0; i < 7; i++) {
		yp[i] = cy;
	}
	xp[0] = (cx);
	zp[0] = (cz + 110);
	xp[1] = (cx - 35);
	zp[1] = (cz + 50);
	xp[2] = (cx - 10);
	zp[2] = (cz + 50);
	xp[3] = (cx - 15);
	zp[3] = (cz - 50);
	xp[4] = (cx + 15);
	zp[4] = (cz - 50);
	xp[5] = (cx + 10);
	zp[5] = (cz + 50);
	xp[6] = (cx + 35);
	zp[6] = (cz + 50);
	var an = 0;
	if (!pntcar) {
		var ad = 180;
		if ((cp.x[pnt] - car[im].x) > 0) {
			ad = 0;
		}
		an =  - (90 + ad + ((Math.atan(((cp.z[pnt] - car[im].z) / (cp.x[pnt] - car[im].x))) / 0.017453292519943295)));
	} else {
		findonscreen();
		var pnti = 0;
		var clospy = -1;
		var gotons = false;
		for (var i = 0; i < ncars; i++) {
			if (i != im) {
				var pycar = pyo((car[im].x / 10), (car[i].x / 10), (car[im].z / 10), (car[i].z / 10));
				if ((pycar < clospy) || (clospy == -1)) {
					if ((!gotons) || (onscreen[i])) {
						if (cp.dested[i] == 0) {
							pnti = i;
							clospy = pycar;
							if (onscreen[i]) {
								gotons = true;
							}
						}
					}
				}
			}
		}
		var ad = 180;
		if ((car[pnti].x - car[im].x) > 0) {
			ad = 0;
		}
		an =  - (90 + ad + ((Math.atan(((car[pnti].z - car[im].z) / (car[pnti].x - car[im].x))) / 0.017453292519943295)));
		var stspace = "";
		for (var i = 0; i < carDefinition.names[car[pnti].typ].length; i++) {
			stspace += "  ";
		}
		//pointtocar
		
		var trav = (98 * (hitmag[pnti] / carDefinition.maxmag[car[pnti].typ]));
		if (trav > 98) {
			//trav = 98;
		}
		var r = 0;
		var g = 255;
		var b = 0;
		if (trav > 33) {
			r = (200 + (189 * ((trav - 33) / 65)));
			g = (200 - (189 * ((trav - 33) / 65)));
		}
		if (trav > 70) {
			if (dmcnt < 10) {
				if (dmflk2) {
					g = 170;
					dmflk2 = false;
				} else {
					dmflk2 = true;
				}
			}
			if (frgm >= physicsMultiplier) {
				dmcnt++;
			}
			if (dmcnt > (167 - (trav * 1.5))) {
				dmcnt = 0;
			}
		}
		
		//lalign, (6 * avm)
		drawbarSimple((560 * mw), (15 * avm), "#FC4D00", "#B20000", "rgb(" + r + "," + g + "," + b + ")", (trav / 98));
		
		drawcs(16, "[" + stspace + "]", 76, 67, 240, 1);
		drawcs(18, carDefinition.names[car[pnti].typ], 0, 0, 0, 1);
	}
	an += camxz;
	while (an < 0) {
		an += 360;
	}
	while (an > 180) {
		an -= 360;
	}
	if (!pntcar) {
		if (an > 130) {
			an = 130;
		}
		if (an < -130) {
			an = -130;
		}
	} else {
		if (an > 100) {
			an = 100;
		}
		if (an < -100) {
			an = -100;
		}
	}
	if (Math.abs(ana - an) < 180) {
		if (Math.abs(ana - an) < 10) {
			ana = an;
		} else {
			if (ana < an) {
				ana += 10;
			} else {
				ana -= 10;
			}
		}
	} else {
		if (an < 0) {
			ana += 15;
			if (ana > 180) {
				ana -= 360;
			}
		}
		if (an > 0) {
			ana -= 15;
			if (ana < -180) {
				ana += 360;
			}
		}
	}
	rotate(xp, zp, cx, cz, ana, 7);
	an = Math.abs(ana);
	if (!pntcar) {
		if ((an > 7) || (misdcp > 0) || (misdcp == -2) || (cntan != 0)) {
			for (var i = 0; i < 7; i++) {
				xp[i] = (xs(xp[i], zp[i]) * 1.6 * avm);
				yp[i] = (ys(yp[i], zp[i]) * 1.6 * avm);
				xp[i] += (640 * mw);
				yp[i] += ((360 + adm) * mh);
			}
			var r = 190;
			var g = 255;
			var b = 0;
			if (misdcp <= 0) {
				if ((an <= 45) && (misdcp != -2) && (cntan == 0)) {
					rd.globalAlpha = (an / 45);
				}
				if (an >= 90) {
					var tr = 255;
					r = (((r * (140 - an)) + (tr * (an - 90))) / 50);
					if (r > 255) {
						r = 255;
					}
				}
			} else {
				if (flk) {
					r = 255;
					flk = false;
				} else {
					r = 255;
					g = 220;
					flk = true;
				}
			}
			rd.fillStyle = "rgb(" + r + "," + g + "," + b + ")";
			fillPolygon(xp, yp, 7);
			rd.globalAlpha = 1;
			r = 115;
			g = 170;
			b = 0;
			if (misdcp <= 0) {
				if ((an <= 45) && (misdcp != -2) && (cntan == 0)) {
					rd.globalAlpha = (an / 45);
				}
			} else {
				if (flk) {
					r = 255;
					g = 0;
				}
			}
			rd.strokeStyle = "rgb(" + r + "," + g + "," + b + ")";
			rd.lineWidth = (2.6 * avm);
			drawPolygon(xp, yp, 7);
			rd.globalAlpha = 1;
		}
	} else {
		for (var i = 0; i < 7; i++) {
			xp[i] = (xs(xp[i], zp[i]) * 1.6 * avm);
			yp[i] = (ys(yp[i], zp[i]) * 1.6 * avm);
			xp[i] += (640 * mw);
			yp[i] += ((360 + adm) * mh);
		}
		var r = 159;
		var g = 207;
		var b = 255;
		rd.fillStyle = "rgb(" + r + "," + g + "," + b + ")";
		fillPolygon(xp, yp, 7);
		r = 120;
		g = 114;
		b = 255;
		rd.strokeStyle = "rgb(" + r + "," + g + "," + b + ")";
		rd.lineWidth = (2.6 * avm);
		drawPolygon(xp, yp, 7);
	}
}
var onscreen = [];
function findonscreen() {
	for (var i = 0; i < ncars; i++) {
		onscreen[i] = false;
		if (i != im) {
			var isinfront = false;
			if ((Math.abs(car[im].mat[8]) > Math.abs(car[im].mat[9])) && (Math.abs(car[im].mat[8]) > Math.abs(car[im].mat[10]))) {
				if (car[im].mat[8] > 0) {
					if (car[i].x > car[im].x) {
						isinfront = true;
					}
				} else {
					if (car[i].x < car[im].x) {
						isinfront = true;
					}
				}
			}
			if ((Math.abs(car[im].mat[9]) > Math.abs(car[im].mat[8])) && (Math.abs(car[im].mat[9]) > Math.abs(car[im].mat[10]))) {
				if (car[im].mat[9] > 0) {
					if (car[i].y > car[im].y) {
						isinfront = true;
					}
				} else {
					if (car[i].y < car[im].y) {
						isinfront = true;
					}
				}
			}
			if ((Math.abs(car[im].mat[10]) > Math.abs(car[im].mat[8])) && (Math.abs(car[im].mat[10]) > Math.abs(car[im].mat[9]))) {
				if (car[im].mat[10] > 0) {
					if (car[i].z > car[im].z) {
						isinfront = true;
					}
				} else {
					if (car[i].z < car[im].z) {
						isinfront = true;
					}
				}
			}
			if (isinfront) {
				var onscpos = getonscreen(cmat, car[i]);
				if ((onscpos[0] >  - (15 * mw)) && (onscpos[0] < (canw + (15 * mw)))) {
					onscreen[i] = true;
				}
			}
		}
	}
}
function fillPolygon(xd, yd, nd) {
	rd.beginPath();
	rd.moveTo(xd[0], yd[0]);
	for (var i = 1; i < nd; i++) {
		rd.lineTo(xd[i], yd[i]);
	}
	rd.closePath();
	rd.fill();
}
function drawPolygon(xd, yd, nd) {
	rd.beginPath();
	rd.moveTo(xd[0], yd[0]);
	for (var i = 1; i < nd; i++) {
		rd.lineTo(xd[i], yd[i]);
	}
	rd.closePath();
	rd.stroke();
}
function xs(x, z) {
	return ((((z - 400) * -x) / z) + x);
}
function ys(y, z) {
	return ((((z - 400) * -y) / z) + y);
}
function drawcs(y, cs, r, g, b, typ) {
	rd.letterSpacing = "0px";
	rd.font = "" + (11 * (mh + mw)) + "px verd";
	if (typ == 1 || typ == 2) {
		rd.letterSpacing = "1px";
		rd.font = "" + (13 * (mh + mw)) + "px adventure";
	}
	if (typ == 3) {
		rd.letterSpacing = "1px";
		rd.font = "" + (24 * (mh + mw)) + "px adventure";
	}
	rd.textAlign = "center";
	rd.textBaseline = "middle";
	rd.fillStyle = "rgb(" + r + "," + g + "," + b + ")";
	if (typ == 2) {
		rd.globalAlpha = 0.67;
	}
	rd.fillText(cs, (640 * mw), (y * mh));
	if (typ == 2) {
		rd.globalAlpha = 1;
	}
}
function drawbar(xb, yb, cb1, cb2, cbf, fct) {
	rd.fillStyle = cbf;
	rd.fillRect((xb + (7 * avm)), (yb + (6 * avm)), (166 * fct * avm), (18 * avm));
	var grd = rd.createLinearGradient(xb, yb, xb, (yb + (30 * avm)));
	grd.addColorStop(0, cb1);
	grd.addColorStop(1, cb2);
	rd.fillStyle = grd;
	rd.beginPath();
	rd.moveTo(xb, yb);
	rd.lineTo((xb - (9 * avm)), (yb + (10 * avm)));
	rd.lineTo((xb - (1.5 * avm)), (yb + (27 * avm)));
	rd.lineTo((xb + (10 * avm)), (yb + (30 * avm)));
	rd.lineTo((xb + (92 * avm)), (yb + (30 * avm)));
	rd.lineTo((xb + (92 * avm)), (yb + (24 * avm)));
	rd.lineTo((xb + (7 * avm)), (yb + (24 * avm)));
	rd.lineTo((xb + (7 * avm)), (yb + (6 * avm)));
	rd.lineTo((xb + (92 * avm)), (yb + (6 * avm)));
	rd.lineTo((xb + (92 * avm)), yb);
	rd.closePath();
	rd.fill();
	rd.beginPath();
	rd.moveTo((xb + (180 * avm)), (yb + (30 * avm)));
	rd.lineTo((xb + (189 * avm)), (yb + (20 * avm)));
	rd.lineTo((xb + (181.5 * avm)), (yb + (3 * avm)));
	rd.lineTo((xb + (170 * avm)), yb);
	rd.lineTo((xb + (90 * avm)), yb);
	rd.lineTo((xb + (90 * avm)), (yb + (6 * avm)));
	rd.lineTo((xb + (173 * avm)), (yb + (6 * avm)));
	rd.lineTo((xb + (173 * avm)), (yb + (24 * avm)));
	rd.lineTo((xb + (90 * avm)), (yb + (24 * avm)));
	rd.lineTo((xb + (90 * avm)), (yb + (30 * avm)));
	rd.closePath();
	rd.fill();
}

function drawbarSimple(xb, yb, cb1, cb2, cbf, fct) {
	rd.fillStyle = cbf;
	rd.fillRect((xb + (7 * avm)), (yb + (6 * avm)), (166 * fct * avm), (12 * avm));
}

var wasonit = [0, 0, 0, 0];
// NEW OPTIONAL PARAMETERS: 
// 'style' (0 = rLit, 1 = rectangle, 2 = classic (pill style nfm2) )
// 'outlineWidth' (Thickness of the stroke in pixels, e.g., 2, 4, 5)
// 'disableShadow' (Set to true to turn off the faux-3D offset shadow)
function drawbutton(onx, xb, yb, wb, hb, cb1, cb2, cb3, cb4, typ, txt, fz, opa, img, iopa, flak, style, outlineWidth, disableShadow, textColour) {
	if (style == "rectangle") style = 1;
	if (style == "classic") style = 2;
	wb = (wb * avm);
	hb = (hb * avm);
	
	// Cleanly define the Main Button and Shadow coordinates
	var mainX = xb - (wb * 0.5);
	var mainY = yb;
	var shadowX = mainX + (5 * avm);
	var shadowY = mainY + (4 * avm);
	
	var clknow = false;
	var hasonx = false;
	
	var mnms = nms;
	if (mnms < 1) {
		mnms = 1;
	}
	
	// --- 1. TOUCH/MOUSE DETECTION ---
	var hitXMin = (!style) ? mainX - (hb * 0.3) : mainX;
	var hitXMax = (!style) ? mainX + wb + (hb * 0.3) : mainX + wb;

	for (var i = 0; i < mnms; i++) {
		var touchX = xm[i] * (window.inputScaleX || 1);
var touchY = ym[i] * (window.inputScaleY || 1);
		
		if (touchX > hitXMin && touchX < hitXMax && touchY > mainY && touchY < mainY + hb) {
			if (mdown) {
				wasonit[i] = onx;
				hasonx = true;
			} else {
				if (wasonit[i] == onx) {
					clknow = true;
					wasonit[i] = 0;
				}
			}
		} else {
			if (wasonit[i] == onx) {
				wasonit[i] = 0;
			}
		}
	}
	
	var flwu = 2;
	var flhu = 0.5;
	if (flak) {
		flwu = flw;
		flhu = flh;
	}
	
	// --- HELPER: Draws the requested path shape ---
	function buildButtonPath(x, y, w, h) {
		rd.beginPath();
		if (style === 1) {
			rd.rect(x, y, w, h); // Rectangle
		} else if (style === 2) {
			var r = h * 0.5; // Pill
			rd.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5);
			rd.arc(x + w - r, y + r, r, Math.PI * 1.5, Math.PI / 2);
		} else {
			// Classic NFM Jagged Polygon
			rd.moveTo(x, y);
			rd.lineTo((x - (h * 0.3)), (y + (h * 0.3334)));
			rd.lineTo((x - (h * 0.05)), (y + (h * 0.9)));
			rd.lineTo((x + (h * 0.1)), (y + h));
			rd.lineTo((x + w), (y + h));
			rd.lineTo((x + w + (h * 0.3)), (y + (h * 0.6667)));
			rd.lineTo((x + w + (h * 0.05)), (y + (h * 0.1)));
			rd.lineTo((x + w - (h * 0.1)), y);
		}
		rd.closePath();
	}
	
	// --- 2. DRAW DROP SHADOW (Faux-3D) ---
	// If the mouse isn't clicking it, AND we didn't disable the shadow...
	if (!hasonx && !disableShadow) {
		var shadowGrd = rd.createLinearGradient(shadowX, shadowY - (hb * 0.5), shadowX + (wb * 0.5 * flwu), shadowY - (hb * 0.5) + (hb * flhu));
		shadowGrd.addColorStop(0, cb3);
		shadowGrd.addColorStop(1, cb4);
		rd.fillStyle = shadowGrd;
		
		buildButtonPath(shadowX, shadowY, wb, hb);
		rd.fill();
	}
	
	// --- 3. DRAW MAIN BUTTON ---
	var grd = rd.createLinearGradient(mainX, mainY - (hb * 0.5), mainX + (wb * flwu * 0.5), mainY - (hb * 0.5) + (hb * flhu * 2.0));
	grd.addColorStop(0, cb1);
	grd.addColorStop(1, cb2);
	rd.fillStyle = grd;
	
	buildButtonPath(mainX, mainY, wb, hb);
	rd.fill();
	
	// --- 4. DRAW SOLID OUTLINE ---
	if (outlineWidth > 0) {
		// Multiply by 'avm' so the stroke scales perfectly with High-DPI displays!
		rd.lineWidth = outlineWidth * avm; 
		
		// Use the 3rd color parameter (cb3) as the solid outline color
		rd.strokeStyle = cb3; 
		rd.stroke();
	}
	
	// --- 5. DRAW TEXT AND ICONS (Unchanged) ---
	var wti = 0;
	if (typ == 0 || typ == 3) {
		rd.font = "" + (fz * (mh + mw)) + "px adventure";
		rd.letterSpacing = "1px";
		wti = (rd.measureText(txt).width + (10 * avm) + (img.width * avm * rdres));
	}
	if (typ == 1) {
		rd.font = "" + (fz * (mh + mw)) + "px adventure";
		rd.letterSpacing = "1px";
		wti = rd.measureText(txt).width;
	}
	if (typ == 2) {
		wti = (img.width * avm * rdres);
	}
	
	if (typ == 0 || typ == 1) {
		rd.textBaseline = "middle";
		rd.textAlign = "left";
		rd.fillStyle = textColour || "#000000"; // Defaults to black if no color is provided!
		rd.globalAlpha = opa;
		rd.fillText(txt, (mainX + (wb * 0.5) - (wti * 0.5) + (fz * avm * 0.3)), (mainY + (hb * 0.5) - (fz * avm * 0.25)));
		rd.globalAlpha = 1;
	}
	if (typ == 0 || typ == 2) {
		rd.globalAlpha = iopa;
		rd.drawImage(img, (mainX + (wb * 0.5) + (wti * 0.5) - (img.width * avm * rdres)), (mainY + (hb * 0.5) - (img.height * avm * 0.5 * rdres)), (img.width * avm * rdres), (img.height * avm * rdres));
		rd.globalAlpha = 1;
	}
	if (typ == 3) {
		rd.globalAlpha = iopa;
		rd.drawImage(img, (mainX + (wb * 0.5) - (wti * 0.5)), (mainY + (hb * 0.5) - (img.height * avm * 0.5 * rdres)), (img.width * avm * rdres), (img.height * avm * rdres));
		rd.globalAlpha = 1;
		rd.textBaseline = "middle";
		rd.textAlign = "left";
		rd.fillStyle = textColour || "#000000"; // Defaults to black if no color is provided!
		rd.globalAlpha = opa;
		rd.fillText(txt, (mainX + (wb * 0.5) + (wti * 0.5) - rd.measureText(txt).width - (fz * avm * 0.3)), (mainY + (hb * 0.5) - (fz * avm * 0.25)));
		rd.globalAlpha = 1;
	}
	
	return clknow;
}
function oncla(onx, xa, ya, wa, ha) {
	var oncl = 0;
	var mnms = nms;
	if (mnms < 1) {
		mnms = 1;
	}
	for (var i = 0; i < mnms; i++) {
		var touchX = xm[i] * (window.inputScaleX || 1);
var touchY = ym[i] * (window.inputScaleY || 1);
		if ((touchX > xa) && (touchX < (xa + wa)) && (touchY > ya) && (touchY < (ya + ha))) {
			if (mdown) {
				wasonit[i] = onx;
				oncl = 1;
			} else {
				if (wasonit[i] == onx) {
					oncl = 2;
					wasonit[i] = 0;
				}
			}
		} else {
			if (wasonit[i] == onx) {
				wasonit[i] = 0;
			}
		}
	}
	return oncl;
}

// NEW OPTIONAL PARAMETER: 'style' (0/undefined = Classic, 1 = Rectangle)
function drawcoolrect(xb, yb, wb, hb, cb1, cb2, cbs, per, style) {
	if (style == "rectangle") style = 1;
	wb = (wb * avm);
	hb = (hb * avm);
	var xbd = (xb - (wb * 0.5));
	var ybd = yb;

	if (style === 1) {
		// --- STYLE 1: CLEAN RECTANGLE ---
		// Gradient falls perfectly from top to bottom
		//var grd = rd.createLinearGradient(xbd, ybd, xbd, ybd + hb);
		var grd = rd.createLinearGradient(xbd, (ybd - (hb * 0.5)), (xbd + wb), (ybd + (hb * 0.5))); //horizontal
		grd.addColorStop(0, cb1);
		grd.addColorStop(1, cb2);
		rd.fillStyle = grd;
		
		// Fill inner bar based on percentage
		rd.fillRect(xbd, ybd, wb * per, hb);
		
		// Stroke the max-width boundary
		rd.lineWidth = (3 * avm);
		rd.strokeStyle = cbs;
		rd.strokeRect(xbd, ybd, wb, hb);
		
	} else {
		// --- STYLE 0 / DEFAULT: CLASSIC NFM JAGGED POLYGON ---
		// Gradient stretches diagonally to match the slanted edges
		var grd = rd.createLinearGradient(xbd, (ybd - (hb * 0.5)), (xbd + wb), (ybd + (hb * 0.5)));
		grd.addColorStop(0, cb1);
		grd.addColorStop(1, cb2);
		rd.fillStyle = grd;
		
		// Fill inner bar based on percentage
		rd.beginPath();
		rd.moveTo(xbd, ybd);
		rd.lineTo((xbd - (hb * 0.3)), (ybd + (hb * 0.3334)));
		rd.lineTo((xbd - (hb * 0.05)), (ybd + (hb * 0.9)));
		rd.lineTo((xbd + (hb * 0.1)), (ybd + hb));
		rd.lineTo((xbd + (wb * per)), (ybd + hb));
		rd.lineTo((xbd + (wb * per) + (hb * 0.3)), (ybd + (hb * 0.6667)));
		rd.lineTo((xbd + (wb * per) + (hb * 0.05)), (ybd + (hb * 0.1)));
		rd.lineTo((xbd + (wb * per) - (hb * 0.1)), ybd);
		rd.closePath();
		rd.fill();
		
		// Stroke the max-width boundary
		rd.lineWidth = (3 * avm);
		rd.strokeStyle = cbs;
		rd.beginPath();
		rd.moveTo(xbd, ybd);
		rd.lineTo((xbd - (hb * 0.3)), (ybd + (hb * 0.3334)));
		rd.lineTo((xbd - (hb * 0.05)), (ybd + (hb * 0.9)));
		rd.lineTo((xbd + (hb * 0.1)), (ybd + hb));
		rd.lineTo((xbd + wb), (ybd + hb));
		rd.lineTo((xbd + wb + (hb * 0.3)), (ybd + (hb * 0.6667)));
		rd.lineTo((xbd + wb + (hb * 0.05)), (ybd + (hb * 0.1)));
		rd.lineTo((xbd + wb - (hb * 0.1)), ybd);
		rd.closePath();
		rd.stroke();
	}
}

function createbordo() {
	for (var i = 0; i < 16; i++) {
		xsp[i] = (50 + (i * 73.75) + (Math.random() * 60) - 30);
		ysp[i] = (50 + (Math.random() * 30) - 15);
	}
	var cntout = 0;
	for (var i = 0; i < 14; i++) {
		if ((cntout == 0) && (Math.abs(ysp[i] - ysp[i + 1]) < 7) && (Math.abs(ysp[i] - ysp[i + 2]) < 7) && (xsp[i + 1] < 460 || xsp[i + 1] > 820)) {
			if (Math.random() > Math.random() || xsp[i + 1] > 820) {
				ysp[i + 1] += (30 + (Math.random() * 30));
				xsp[i] = (((xsp[i + 1] * 5) + xsp[i]) / 6);
				xsp[(i + 2)] = (((xsp[i + 1] * 5) + xsp[(i + 2)]) / 6);
			}
			cntout = 3;
		}
		if (cntout != 0) {
			cntout--;
		}
	}
	for (var i = 16; i < 25; i++) {
		xsp[i] = (1230 + (Math.random() * 30) - 15);
		ysp[i] = (50 + ((i - 16) * 68.88) + (Math.random() * 60) - 30);
	}
	cntout = 0;
	for (var i = 16; i < 23; i++) {
		if ((cntout == 0) && (Math.abs(xsp[i] - xsp[i + 1]) < 7) && (Math.abs(xsp[i] - xsp[i + 2]) < 7) && (ysp[i + 1] < 330)) {
			xsp[i + 1] -= (30 + (Math.random() * 30));
			ysp[i] = (((ysp[i + 1] * 5) + ysp[i]) / 6);
			ysp[(i + 2)] = (((ysp[i + 1] * 5) + ysp[(i + 2)]) / 6);
			cntout = 10;
		}
		if (cntout != 0) {
			cntout--;
		}
	}
	for (var i = 25; i < 41; i++) {
		xsp[i] = (1230 - ((i - 25) * 73.75) + (Math.random() * 60) - 30);
		ysp[i] = (670 + (Math.random() * 30) - 15);
	}
	cntout = 0;
	var vony = 876;
	if (cp.stage == 1 || cp.stage == 2) {
		vony = 580;
	}
	for (var i = 25; i < 39; i++) {
		if ((cntout == 0) && (Math.abs(ysp[i] - ysp[i + 1]) < 7) && (Math.abs(ysp[i] - ysp[i + 2]) < 7) && (xsp[i + 1] < vony) && ((xsp[i + 1] > 572) || (!hastip))) {
			if (Math.random() > Math.random()) {
				ysp[i + 1] -= (30 + (Math.random() * 30));
				xsp[i] = (((xsp[i + 1] * 5) + xsp[i]) / 6);
				xsp[(i + 2)] = (((xsp[i + 1] * 5) + xsp[(i + 2)]) / 6);
			}
			cntout = 3;
		}
		if (cntout != 0) {
			cntout--;
		}
	}
	for (var i = 41; i < 50; i++) {
		xsp[i] = (50 + (Math.random() * 30) - 15);
		ysp[i] = (670 - ((i - 41) * 68.88) + (Math.random() * 60) - 30);
	}
	cntout = 0;
	for (var i = 41; i < 48; i++) {
		if ((cntout == 0) && (Math.abs(xsp[i] - xsp[i + 1]) < 7) && (Math.abs(xsp[i] - xsp[i + 2]) < 7) && (ysp[i + 1] < 330 || ysp[i + 1] > 450)) {
			if (Math.random() > Math.random()) {
				xsp[i + 1] += (30 + (Math.random() * 30));
				ysp[i] = (((ysp[i + 1] * 5) + ysp[i]) / 6);
				ysp[(i + 2)] = (((ysp[i + 1] * 5) + ysp[(i + 2)]) / 6);
			}
			cntout = 3;
		}
		if (cntout != 0) {
			cntout--;
		}
	}
	xsp[50] = xsp[0];
	ysp[50] = ysp[0];
}
function floatytalk(x, y, width, height, cornerRadius) {
	rd.beginPath();
	rd.moveTo(x + cornerRadius, y);
	rd.lineTo(x + width - cornerRadius, y);
	rd.quadraticCurveTo(x + width, y, x + width, y + cornerRadius);
	rd.lineTo(x + width, y + height - cornerRadius);
	rd.quadraticCurveTo(x + width, y + height, x + width - cornerRadius, y + height);
	rd.lineTo(x + cornerRadius, y + height);
	rd.quadraticCurveTo(x, y + height, x, y + height - cornerRadius);
	var fm = mw;
	if ((mw / mh) > 1.2) {
		fm *= (1.2 / (mw / mh));
	}
	rd.lineTo(x, ((260 * mh) + (200 * fm)));
	rd.lineTo((150 * fm), ((260 * mh) + (200 * fm)));
	rd.lineTo(x, ((260 * mh) + (230 * fm)));
	rd.lineTo(x, y + cornerRadius);
	rd.quadraticCurveTo(x, y, x + cornerRadius, y);
	rd.fill();
}
function floatythink(x, y, width, height, cornerRadius) {
	rd.beginPath();
	rd.moveTo(x + cornerRadius, y);
	rd.lineTo(x + width - cornerRadius, y);
	rd.quadraticCurveTo(x + width, y, x + width, y + cornerRadius);
	rd.lineTo(x + width, y + height - cornerRadius);
	rd.quadraticCurveTo(x + width, y + height, x + width - cornerRadius, y + height);
	rd.lineTo(x + cornerRadius, y + height);
	rd.quadraticCurveTo(x, y + height, x, y + height - cornerRadius);
	rd.lineTo(x, y + cornerRadius);
	rd.quadraticCurveTo(x, y, x + cornerRadius, y);
	rd.fill();
}
function newrepcar() {
	return {
		x: [],
		y: [],
		z: [],
		xy: [],
		xz: [],
		zy: [],
		wzy: [],
		wxz: [],
		avnx: [],
		avny: [],
		avnz: [],
		nreg: 0,
		regat: [],
		regnr: [],
		regk: [],
		regmag: [],
		regmtch: [],
		nfix: 0,
		fixat: [],
		destat: 700,
		destedbyzero: 0,
		ndst: 0,
		dstat: [],
		tskd: [],
		mst: [],
		dx: [],
		dy: [],
		dz: [],
		sx: [],
		sz: [],
		smag: [],
		tlt: [],
		capsz: []
	};
}
function newrepsprks() {
	return {
		n: 0,
		sprkat: [],
		cn: [],
		x: [],
		y: [],
		z: [],
		sx: [],
		sy: [],
		sz: [],
		cap: []
	};
}
var repcar = null;
var hrepcar = null;
var repsprks = null;
var hrepsprks = null;
var reponcheckpoint = [];
var reponlastcheck = [];
var hreponcheckpoint = [];
var hreponlastcheck = [];
var nrec = 0;
var htyp = 0;
var hat = 0;
var hscar = 0;
var hpowerup = 0;
var rpdcatch = 0;
var catchfin = 0;
function inishrecord() {
	if (repcar != null) {
		repcar = null;
	}
	if (hrepcar != null) {
		hrepcar = null;
	}
	repcar = [];
	hrepcar = [];
	for (var c = 0; c < ncars; c++) {
		repcar[c] = newrepcar();
		for (var i = 0; i < 430; i++) {
			repcar[c].x[i] = 0;
			repcar[c].y[i] = 0;
			repcar[c].z[i] = 0;
			repcar[c].xy[i] = 0;
			repcar[c].xz[i] = 0;
			repcar[c].zy[i] = 0;
			repcar[c].wzy[i] = 0;
			repcar[c].wxz[i] = 0;
			repcar[c].avnx[i] = 0;
			repcar[c].avny[i] = 0;
			repcar[c].avnz[i] = 0;
		}
		hrepcar[c] = newrepcar();
		for (var i = 0; i < 430; i++) {
			hrepcar[c].x[i] = 0;
			hrepcar[c].y[i] = 0;
			hrepcar[c].z[i] = 0;
			hrepcar[c].xy[i] = 0;
			hrepcar[c].xz[i] = 0;
			hrepcar[c].zy[i] = 0;
			hrepcar[c].wzy[i] = 0;
			hrepcar[c].wxz[i] = 0;
			hrepcar[c].avnx[i] = 0;
			hrepcar[c].avny[i] = 0;
			hrepcar[c].avnz[i] = 0;
		}
	}
	if (repsprks != null) {
		repsprks = null;
	}
	if (hrepsprks != null) {
		hrepsprks = null;
	}
	repsprks = newrepsprks();
	hrepsprks = newrepsprks();
	for (var i = 0; i < 430; i++) {
		reponcheckpoint[i] = 0;
		reponlastcheck[i] = 0;
	}
	nrec = 0;
	htyp = 0;
	hpowerup = 0;
	hat = 0;
	hscar = 0;
	catchfin = 0;
}
function record() {
	for (var c = 0; c < ncars; c++) {
		for (var i = 0; i < 429; i++) {
			repcar[c].x[i] = repcar[c].x[i + 1];
			repcar[c].y[i] = repcar[c].y[i + 1];
			repcar[c].z[i] = repcar[c].z[i + 1];
			repcar[c].xy[i] = repcar[c].xy[i + 1];
			repcar[c].xz[i] = repcar[c].xz[i + 1];
			repcar[c].zy[i] = repcar[c].zy[i + 1];
			repcar[c].wzy[i] = repcar[c].wzy[i + 1];
			repcar[c].wxz[i] = repcar[c].wxz[i + 1];
			if (repcar[c].destat != 700) {
				repcar[c].avnx[i] = repcar[c].avnx[i + 1];
				repcar[c].avny[i] = repcar[c].avny[i + 1];
				repcar[c].avnz[i] = repcar[c].avnz[i + 1];
			}
		}
		repcar[c].x[429] = car[c].x;
		repcar[c].y[429] = car[c].y;
		repcar[c].z[429] = car[c].z;
		repcar[c].xy[429] = car[c].xy;
		repcar[c].xz[429] = car[c].xz;
		repcar[c].zy[429] = car[c].zy;
		repcar[c].wzy[429] = car[c].wzy;
		repcar[c].wxz[429] = car[c].wxz;
		if (repcar[c].destat != 700) {
			repcar[c].avnx[429] = ((cornerVelX[c][0] + cornerVelX[c][1] + cornerVelX[c][2] + cornerVelX[c][3]) / 4);
			repcar[c].avny[429] = ((cornerVelY[c][0] + cornerVelY[c][1] + cornerVelY[c][2] + cornerVelY[c][3]) / 4);
			repcar[c].avnz[429] = ((cornerVelZ[c][0] + cornerVelZ[c][1] + cornerVelZ[c][2] + cornerVelZ[c][3]) / 4);
		}
		for (var i = 0; i < repcar[c].nreg; i++) {
			repcar[c].regat[i]--;
		}
		for (var i = 0; i < repcar[c].nfix; i++) {
			repcar[c].fixat[i]--;
		}
		for (var i = 0; i < repcar[c].ndst; i++) {
			repcar[c].dstat[i]--;
		}
		if (repcar[c].destat != 700) {
			repcar[c].destat--;
			if (repcar[c].destat == 328) {
				if (c == 0) {
					catchnow(2);
					if (htyp == 2) {
						hat = 327;
					}
				} else {
					if (repcar[c].destedbyzero) {
						catchnow(3);
						if (htyp == 3) {
							hat = Math.floor((160 + repcar[c].destedbyzero) * 1.42);
							hscar = c;
						}
					}
				}
			}
		}
	}
	for (var i = 0; i < repsprks.n; i++) {
		repsprks.sprkat[i]--;
	}
	for (var i = 0; i < 430; i++) {
		reponcheckpoint[i] = reponcheckpoint[i + 1];
		reponlastcheck[i] = reponlastcheck[i + 1];
	}
	reponcheckpoint[429] = oncheckpoint;
	reponlastcheck[429] = onlastcheck;
	if (nrec < 430) {
		nrec++;
	}
}
function recordust(tskd, c, mst, x, y, z, sx, sz, smag, tlt, capsz) {
	var ui = -1;
	for (var i = 0; i < repcar[c].ndst; i++) {
		if (repcar[c].dstat[i] < 0) {
			ui = i;
			break;
		}
	}
	if (ui == -1) {
		ui = repcar[c].ndst;
		repcar[c].ndst++;
	}
	repcar[c].dstat[ui] = 430;
	repcar[c].tskd[ui] = tskd;
	repcar[c].mst[ui] = mst;
	repcar[c].dx[ui] = x;
	repcar[c].dy[ui] = y;
	repcar[c].dz[ui] = z;
	repcar[c].sx[ui] = sx;
	repcar[c].sz[ui] = sz;
	repcar[c].smag[ui] = smag;
	repcar[c].tlt[ui] = tlt;
	repcar[c].capsz[ui] = capsz;
}
function recordsprks(cn, x, y, z, sx, sy, sz, cap) {
	var ui = -1;
	for (var i = 0; i < repsprks.n; i++) {
		if (repsprks.sprkat[i] < 0) {
			ui = i;
			break;
		}
	}
	if (ui == -1) {
		ui = repsprks.n;
		repsprks.n++;
	}
	repsprks.sprkat[ui] = 430;
	repsprks.cn[ui] = cn;
	repsprks.x[ui] = x;
	repsprks.y[ui] = y;
	repsprks.z[ui] = z;
	repsprks.sx[ui] = sx;
	repsprks.sy[ui] = sy;
	repsprks.sz[ui] = sz;
	repsprks.cap[ui] = cap;
}
function catchnow(hty) {
	if (nrec >= 430) {
		for (var c = 0; c < ncars; c++) {
			for (var i = 0; i < 430; i++) {
				hrepcar[c].x[i] = repcar[c].x[i];
				hrepcar[c].y[i] = repcar[c].y[i];
				hrepcar[c].z[i] = repcar[c].z[i];
				hrepcar[c].xy[i] = repcar[c].xy[i];
				hrepcar[c].xz[i] = repcar[c].xz[i];
				hrepcar[c].zy[i] = repcar[c].zy[i];
				hrepcar[c].wzy[i] = repcar[c].wzy[i];
				hrepcar[c].wxz[i] = repcar[c].wxz[i];
				hrepcar[c].avnx[i] = repcar[c].avnx[i];
				hrepcar[c].avny[i] = repcar[c].avny[i];
				hrepcar[c].avnz[i] = repcar[c].avnz[i];
				hrepcar[c].nreg = repcar[c].nreg;
				hrepcar[c].nfix = repcar[c].nfix;
				hrepcar[c].ndst = repcar[c].ndst;
				hrepcar[c].destat = repcar[c].destat;
			}
			for (var i = 0; i < hrepcar[c].nreg; i++) {
				hrepcar[c].regat[i] = repcar[c].regat[i];
				hrepcar[c].regmtch[i] = repcar[c].regmtch[i];
				hrepcar[c].regnr[i] = repcar[c].regnr[i];
				hrepcar[c].regk[i] = repcar[c].regk[i];
				hrepcar[c].regmag[i] = repcar[c].regmag[i];
			}
			for (var i = 0; i < hrepcar[c].nfix; i++) {
				hrepcar[c].fixat[i] = repcar[c].fixat[i];
			}
			for (var i = 0; i < hrepcar[c].ndst; i++) {
				hrepcar[c].dstat[i] = repcar[c].dstat[i];
				hrepcar[c].tskd[i] = repcar[c].tskd[i];
				hrepcar[c].mst[i] = repcar[c].mst[i];
				hrepcar[c].dx[i] = repcar[c].dx[i];
				hrepcar[c].dy[i] = repcar[c].dy[i];
				hrepcar[c].dz[i] = repcar[c].dz[i];
				hrepcar[c].sx[i] = repcar[c].sx[i];
				hrepcar[c].sz[i] = repcar[c].sz[i];
				hrepcar[c].smag[i] = repcar[c].smag[i];
				hrepcar[c].tlt[i] = repcar[c].tlt[i];
				hrepcar[c].capsz[i] = repcar[c].capsz[i];
			}
		}
		hrepsprks.n = repsprks.n;
		for (var i = 0; i < hrepsprks.n; i++) {
			hrepsprks.sprkat[i] = repsprks.sprkat[i];
			hrepsprks.cn[i] = repsprks.cn[i];
			hrepsprks.x[i] = repsprks.x[i];
			hrepsprks.y[i] = repsprks.y[i];
			hrepsprks.z[i] = repsprks.z[i];
			hrepsprks.sx[i] = repsprks.sx[i];
			hrepsprks.sy[i] = repsprks.sy[i];
			hrepsprks.sz[i] = repsprks.sz[i];
			hrepsprks.cap[i] = repsprks.cap[i];
		}
		for (var i = 0; i < 430; i++) {
			hreponcheckpoint[i] = reponcheckpoint[i];
			hreponlastcheck[i] = reponlastcheck[i];
		}
		htyp = hty;
	} else {
		hpowerup = 0;
	}
}
var fr = 0;
var destnow = [];
function rewindreplay() {
	gameState = 9;
	fr = 0;
	camode = 1;
	cim = 0;
	for (var c = 0; c < ncars; c++) {
		destnow[c] = false;
		cntdest[c] = 0;
		embos[c] = 0;
		embodir[c] = 0;
		squash[c] = 0;
		nbsq[c] = 0;
		car[c].fcnt = 0;
		fixcar(c);
		car[c].fxAlpha = 0;
		if (repcar[c].destat < 0) {
			destnow[c] = true;
			cntdest[c] = 7;
		}
		var foundnegfix = 0;
		for (var i = (repcar[c].nfix - 1); i >= 0; i--) {
			if ((repcar[c].fixat[i] < 0) && (foundnegfix == 0)) {
				foundnegfix = repcar[c].fixat[i];
				break;
			}
		}
		for (var i = 0; i < repcar[c].nreg; i++) {
			if (repcar[c].regat[i] < 0) {
				var frget = false;
				if (foundnegfix) {
					if (repcar[c].regat[i] < foundnegfix) {
						frget = true;
					}
				}
				if (!frget) {
					carIsGrounded[c] = repcar[c].regmtch[i];
					regn(repcar[c].regnr[i], repcar[c].regk[i], repcar[c].regmag[i], c);
				}
			}
		}
	}
	
	gameState = 8;
}
function replay() {
	for (var c = 0; c < ncars; c++) {
		if (repcar[c].destat == fr) {
			destnow[c] = true;
		}
		if (destnow[c]) {
			if (cntdest[c] < 6) {
				if (embos[c] == 0) {
					car[c].fxAlpha = 0;
					embodir[c] = Math.floor(Math.random() * 3);
					if (embodir[c] == 3) {
						embodir[c] = 0;
					}
					embomag[c] = (1.2 + (Math.random() * 0.2));
				}
				if (embos[c] == 1) {
					car[c].fxAlpha = 2;
				}
				embos[c]++;
				if (embos[c] == 2) {
					embos[c] = 0;
					cntdest[c]++;
				}
			} else {
				if (cntdest[c] == 6) {
					car[c].fxAlpha = 0;
					embodir[c] = 0;
					chipburn(c);
					embos[c] = 0;
					cntdest[c] = 7;
				}
				firexp(c, repcar[c].avnx[fr], repcar[c].avny[fr], repcar[c].avnz[fr]);
				if (cntdest[c] < 24) {
					embos[c]++;
					if (embos[c] == 5) {
						burn(c);
						embos[c] = 0;
						cntdest[c]++;
					}
				}
			}
		}
		if (!car[c].fcnt) {
			for (var i = 0; i < repcar[c].nfix; i++) {
				if (repcar[c].fixat[i] == fr) {
					car[c].fcnt = 20;
				}
			}
		} else {
			onelec = true;
			car[c].fxAlpha = 0;
			if (car[c].fcnt % 2 == 0) {
				if (Math.random() > 0.333) {
					if (Math.random() > Math.random()) {
						car[c].fxAlpha = 3;
					} else {
						car[c].fxAlpha = 2;
					}
				}
			}
			if (frgm >= physicsMultiplier) {
				if (car[c].fcnt == 20) {
					squash[c] = 0;
					nbsq[c] = 0;
				}
				if (car[c].fcnt == 15) {
					newcar[c] = true;
				}
				if (car[c].fcnt == 5) {
					fixcar(c);
				}
				car[c].fcnt--;
				if (car[c].fcnt == 0) car[c].fxAlpha = 0;
			}
		}
		for (var i = 0; i < repcar[c].nreg; i++) {
			if (repcar[c].regat[i] == fr) {
				carIsGrounded[c] = repcar[c].regmtch[i];
				regn(repcar[c].regnr[i], repcar[c].regk[i], repcar[c].regmag[i], c);
			}
		}
		for (var i = 0; i < repcar[c].ndst; i++) {
			if (repcar[c].dstat[i] == fr) {
				dustup(repcar[c].tskd[i], c, repcar[c].mst[i], repcar[c].dx[i], repcar[c].dy[i], repcar[c].dz[i], repcar[c].sx[i], repcar[c].sz[i], repcar[c].smag[i], repcar[c].tlt[i], repcar[c].capsz[i]);
			}
		}
		car[c].x = repcar[c].x[fr];
		car[c].y = repcar[c].y[fr];
		car[c].z = repcar[c].z[fr];
		car[c].xy = repcar[c].xy[fr];
		car[c].xz = repcar[c].xz[fr];
		car[c].zy = repcar[c].zy[fr];
		car[c].wzy = repcar[c].wzy[fr];
		car[c].wxz = repcar[c].wxz[fr];
		var xmt = [1, 0, 0];
		var ymt = [0, 1, 0];
		var zmt = [0, 0, 1];
		rotomat(xmt, ymt, car[c].xy);
		rotomat(ymt, zmt, car[c].zy);
		rotomat(xmt, zmt, car[c].xz);
		car[c].mat[0] = xmt[0];
		car[c].mat[1] = ymt[0];
		car[c].mat[2] = zmt[0];
		car[c].mat[4] = xmt[1];
		car[c].mat[5] = ymt[1];
		car[c].mat[6] = zmt[1];
		car[c].mat[8] = xmt[2];
		car[c].mat[9] = ymt[2];
		car[c].mat[10] = zmt[2];
		if (embodir[c]) {
			car[c].mat[(embodir[c] * 4)] *= embomag[c];
			car[c].mat[((embodir[c] * 4) + 1)] *= embomag[c];
			car[c].mat[((embodir[c] * 4) + 2)] *= embomag[c];
		}
	}
	for (var i = 0; i < repsprks.n; i++) {
		if (repsprks.sprkat[i] == fr) {
			sprks(repsprks.cn[i], repsprks.x[i], repsprks.y[i], repsprks.z[i], repsprks.sx[i], repsprks.sy[i], repsprks.sz[i], repsprks.cap[i]);
		}
	}
	oncheckpoint = reponcheckpoint[fr];
	onlastcheck = reponlastcheck[fr];
	if (fr == 429) {
		gameState = 11;
		camode = 0;
		cim = 0;
		fr = 0;
	} else {
		fr++;
	}
}
function fastforwardexit() {
	gameState = 9;
	for (var c = 0; c < ncars; c++) {
		if ((repcar[c].destat != 700) && (repcar[c].destat >= fr)) {
			embos[c] = 0;
			cntdest[c] = 7;
		}
		var foundnegfix = 0;
		for (var i = (repcar[c].nfix - 1); i >= 0; i--) {
			if ((repcar[c].fixat[i] >= fr) && (foundnegfix == 0)) {
				foundnegfix = repcar[c].fixat[i];
				break;
			}
		}
		if (foundnegfix) {
			squash[c] = 0;
			nbsq[c] = 0;
			car[c].fcnt = 0;
			fixcar(c);
		}
		for (var i = 0; i < repcar[c].nreg; i++) {
			if (repcar[c].regat[i] >= fr) {
				var frget = false;
				if (foundnegfix) {
					if (repcar[c].regat[i] < foundnegfix) {
						frget = true;
					}
				}
				if (!frget) {
					carIsGrounded[c] = repcar[c].regmtch[i];
					regn(repcar[c].regnr[i], repcar[c].regk[i], repcar[c].regmag[i], c);
				}
			}
		}
		car[c].x = repcar[c].x[429];
		car[c].y = repcar[c].y[429];
		car[c].z = repcar[c].z[429];
		car[c].xy = repcar[c].xy[429];
		car[c].xz = repcar[c].xz[429];
		car[c].zy = repcar[c].zy[429];
		car[c].wzy = repcar[c].wzy[429];
		car[c].wxz = repcar[c].wxz[429];
	}
	camode = 0;
	cim = 0;
	gameState = 11;
}
function hrewindhreplay() {
	gameState = 9;
	fr = 0;
	for (var c = 0; c < ncars; c++) {
		destnow[c] = false;
		cntdest[c] = 0;
		embos[c] = 0;
		embodir[c] = 0;
		squash[c] = 0;
		nbsq[c] = 0;
		car[c].fcnt = 0;
		fixcar(c);
		car[c].fxAlpha = 0;
		if (hrepcar[c].destat < 0) {
			destnow[c] = true;
			cntdest[c] = 7;
		}
		var foundnegfix = 0;
		for (var i = (hrepcar[c].nfix - 1); i >= 0; i--) {
			if ((hrepcar[c].fixat[i] < 0) && (foundnegfix == 0)) {
				foundnegfix = hrepcar[c].fixat[i];
				break;
			}
		}
		for (var i = 0; i < hrepcar[c].nreg; i++) {
			if (hrepcar[c].regat[i] < 0) {
				var frget = false;
				if (foundnegfix) {
					if (hrepcar[c].regat[i] < foundnegfix) {
						frget = true;
					}
				}
				if (!frget) {
					carIsGrounded[c] = hrepcar[c].regmtch[i];
					regn(hrepcar[c].regnr[i], hrepcar[c].regk[i], hrepcar[c].regmag[i], c);
				}
			}
		}
	}
	holdf = 0;
	rmode = 0;
	if (htyp == 1) {
		if (Math.random() > Math.random()) {
			rmode = 98;
		} else {
			rmode = 43;
		}
	}
	if (htyp == 2) {
		rmode = 95;
		vxz += 90;
	}
	gameState = 10;
}
function hreplay() {
	for (var c = 0; c < ncars; c++) {
		if (onpausefr) {
	car[c].fxAlpha = 0;
}
		if (!onpausefr) {
		if (hrepcar[c].destat == fr) {
			destnow[c] = true;
		}
		if (destnow[c]) {
			if (cntdest[c] < 6) {
				if (embos[c] == 0) {
					car[c].fxAlpha = 0;
					embodir[c] = Math.floor(Math.random() * 3);
					if (embodir[c] == 3) {
						embodir[c] = 0;
					}
					embomag[c] = (1.2 + (Math.random() * 0.2));
				}
				if (embos[c] == 1) {
					car[c].fxAlpha = 2;
				}
				embos[c]++;
				if (embos[c] == 2) {
					embos[c] = 0;
					if (!onpausefr) {
						cntdest[c]++;
					}
				}
			} else {
				if (cntdest[c] == 6) {
					car[c].fxAlpha = 0;
					embodir[c] = 0;
					chipburn(c);
					embos[c] = 0;
					cntdest[c] = 7;
				}
				firexp(c, hrepcar[c].avnx[fr], hrepcar[c].avny[fr], hrepcar[c].avnz[fr]);
				if (cntdest[c] < 24) {
					embos[c]++;
					if (embos[c] == 5) {
						burn(c);
						embos[c] = 0;
						cntdest[c]++;
					}
				}
			}
		}
	} else if (car[c].fcnt) {
			for (var i = 0; i < hrepcar[c].nfix; i++) {
				if (hrepcar[c].fixat[i] == fr) {
					car[c].fcnt = 20;
				}
			}
		} else {
			onelec = true;
			car[c].fxAlpha = 0;
			if (car[c].fcnt % 2 == 0) {
				if (Math.random() > 0.333) {
					if (Math.random() > Math.random()) {
						car[c].fxAlpha = 3;
					} else {
						car[c].fxAlpha = 2;
					}
				}
			}
			if (frgm >= physicsMultiplier) {
				if (car[c].fcnt == 20) {
					squash[c] = 0;
					nbsq[c] = 0;
				}
				if (car[c].fcnt == 15) {
					newcar[c] = true;
				}
				if (car[c].fcnt == 5) {
					fixcar(c);
				}
				car[c].fcnt--;
				if (car[c].fcnt == 0) car[c].fxAlpha = 0;
			}
		}
		if (!onpausefr) {
			for (var i = 0; i < hrepcar[c].nreg; i++) {
				if (hrepcar[c].regat[i] == fr) {
					carIsGrounded[c] = hrepcar[c].regmtch[i];
					regn(hrepcar[c].regnr[i], hrepcar[c].regk[i], hrepcar[c].regmag[i], c);
				}
			}
		}
		for (var i = 0; i < hrepcar[c].ndst; i++) {
			if (hrepcar[c].dstat[i] == fr) {
				dustup(hrepcar[c].tskd[i], c, hrepcar[c].mst[i], hrepcar[c].dx[i], hrepcar[c].dy[i], hrepcar[c].dz[i], hrepcar[c].sx[i], hrepcar[c].sz[i], hrepcar[c].smag[i], hrepcar[c].tlt[i], hrepcar[c].capsz[i]);
			}
		}
		car[c].x = hrepcar[c].x[fr];
		car[c].y = hrepcar[c].y[fr];
		car[c].z = hrepcar[c].z[fr];
		car[c].xy = hrepcar[c].xy[fr];
		car[c].xz = hrepcar[c].xz[fr];
		car[c].zy = hrepcar[c].zy[fr];
		car[c].wzy = hrepcar[c].wzy[fr];
		car[c].wxz = hrepcar[c].wxz[fr];
		var xmt = [1, 0, 0];
		var ymt = [0, 1, 0];
		var zmt = [0, 0, 1];
		rotomat(xmt, ymt, car[c].xy);
		rotomat(ymt, zmt, car[c].zy);
		rotomat(xmt, zmt, car[c].xz);
		car[c].mat[0] = xmt[0];
		car[c].mat[1] = ymt[0];
		car[c].mat[2] = zmt[0];
		car[c].mat[4] = xmt[1];
		car[c].mat[5] = ymt[1];
		car[c].mat[6] = zmt[1];
		car[c].mat[8] = xmt[2];
		car[c].mat[9] = ymt[2];
		car[c].mat[10] = zmt[2];
		if (embodir[c]) {
			car[c].mat[(embodir[c] * 4)] *= embomag[c];
			car[c].mat[((embodir[c] * 4) + 1)] *= embomag[c];
			car[c].mat[((embodir[c] * 4) + 2)] *= embomag[c];
		}
	}
	for (var i = 0; i < hrepsprks.n; i++) {
		if (hrepsprks.sprkat[i] == fr) {
			sprks(hrepsprks.cn[i], hrepsprks.x[i], hrepsprks.y[i], hrepsprks.z[i], hrepsprks.sx[i], hrepsprks.sy[i], hrepsprks.sz[i], hrepsprks.cap[i]);
		}
	}
	oncheckpoint = hreponcheckpoint[fr];
	onlastcheck = hreponlastcheck[fr];
}

function buildCollisionWireframe(rad) {
	if (!rad.vrt || !rad.tri || !rad.nrm) return;
	
	try {
		var numTriangles = Math.floor(rad.ni / 3);
		if (numTriangles <= 0) return;
		var lineVerts = [];
		var lineColors = [];
		var lineNorms = [];
		
		for (var i = 0; i < numTriangles; i++) {
		// NFM's rad.tri array stores 9 elements per triangle.
		var v0_idx = rad.tri[i * 9];
		var v1_idx = rad.tri[i * 9 + 3];
		var v2_idx = rad.tri[i * 9 + 6];
		
		var n0_idx = rad.tri[i * 9 + 1];
		var nx = rad.nrm[n0_idx * 3];
		var ny = rad.nrm[n0_idx * 3 + 1];
		var nz = rad.nrm[n0_idx * 3 + 2];
		if (nx === 0 && ny === 0 && nz === 0) continue; // Skip physics-disabled polygon
		var nrm = [-nx, ny, nz];
		
		if (v0_idx === undefined || v1_idx === undefined || v2_idx === undefined) continue;
		
		// The physics engine deliberately negates the X-axis for math.
		// We re-negate it here so the visual debug overlay matches the world perfectly.
		var p0 = [-rad.vrt[v0_idx*3], rad.vrt[v0_idx*3+1], rad.vrt[v0_idx*3+2]];
		var p1 = [-rad.vrt[v1_idx*3], rad.vrt[v1_idx*3+1], rad.vrt[v1_idx*3+2]];
		var p2 = [-rad.vrt[v2_idx*3], rad.vrt[v2_idx*3+1], rad.vrt[v2_idx*3+2]];
		
		// Create wireframe edges: Point 0->1, 1->2, 2->0
		lineVerts.push(...p0, ...p1);
		lineVerts.push(...p1, ...p2);
		lineVerts.push(...p2, ...p0);
		
		// Color them neon green
		for(var c = 0; c < 6; c++) {
			lineColors.push(0.0, 1.0, 0.0, 1.0); 
			lineNorms.push(...nrm);
		}
	}
	
	rad.col_edgeCount = lineVerts.length / 3;
	
	rad.col_vbuf = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, rad.col_vbuf);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lineVerts), gl.STATIC_DRAW);
	
	rad.col_cbuf = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, rad.col_cbuf);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lineColors), gl.STATIC_DRAW);
	
	rad.col_nbuf = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, rad.col_nbuf);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lineNorms), gl.STATIC_DRAW);
	} catch(e) { console.error("Collision Mesh Error:", e); }
}

function drawDebugCollisions(rad) {
	if (!window.DEBUG_COLLISIONS || !rad || !rad.col_vbuf || !programInfo[6] || !rad.col_mvMat) return;
	
	gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
	gl.useProgram(programInfo[6].program);
	gl.bindBuffer(gl.ARRAY_BUFFER, rad.col_vbuf);
	gl.vertexAttribPointer(programInfo[6].attribLocations.vertexPosition, 3, gl.FLOAT, false, 0, 0);
	gl.enableVertexAttribArray(programInfo[6].attribLocations.vertexPosition);
	gl.bindBuffer(gl.ARRAY_BUFFER, rad.col_cbuf);
	gl.vertexAttribPointer(programInfo[6].attribLocations.vertexColor, 4, gl.FLOAT, false, 0, 0);
	gl.enableVertexAttribArray(programInfo[6].attribLocations.vertexColor);
	gl.bindBuffer(gl.ARRAY_BUFFER, rad.col_nbuf);
	gl.vertexAttribPointer(programInfo[6].attribLocations.vertexNormal, 3, gl.FLOAT, false, 0, 0);
	gl.enableVertexAttribArray(programInfo[6].attribLocations.vertexNormal);
	
	gl.uniformMatrix4fv(programInfo[6].uniformLocations.projectionMatrix, false, cmat);
	gl.uniformMatrix4fv(programInfo[6].uniformLocations.modelViewMatrix, false, rad.col_mvMat); // USE SAFELY COMPUTED MATRIX
	
	if (programInfo[6].uniformLocations.uCamPos) gl.uniform3f(programInfo[6].uniformLocations.uCamPos, camx, camy, camz);
	if (programInfo[6].uniformLocations.uCarPos && typeof car !== 'undefined' && car[0]) gl.uniform3f(programInfo[6].uniformLocations.uCarPos, car[0].x, car[0].y, car[0].z);
	else gl.uniform3f(programInfo[6].uniformLocations.uCarPos, camx, camy, camz);
	
	gl.disable(gl.DEPTH_TEST);
	gl.lineWidth(2.0);
	gl.drawArrays(gl.LINES, 0, rad.col_edgeCount);
	gl.enable(gl.DEPTH_TEST);
}





window.proceduralClouds = newrad3D();
window.proceduralMountains = newrad3D();

function URandom(seed) {
	this.seed = seed >>> 0;
	this.NextDouble = function() {
		var t = this.seed += 0x6D2B79F5;
		t = Math.imul(t ^ t >>> 15, t | 1);
		t ^= t + Math.imul(t ^ t >>> 7, t | 61);
		return (((t ^ t >>> 14) >>> 0) / 4294967296);
	};
}

function generateProceduralEnvironment(skyc, fogc, cloudsc) {
	window.GLOBAL_GROUND_HEIGHT_OFFSET = 0;

	function getY(javaY) {
		return (javaY * -0.1) + 25.0 + window.GLOBAL_GROUND_HEIGHT_OFFSET;
	}

	// --- DYNAMIC TRACK BOUNDARY CALCULATION ---
	// Instead of relying on hardcoded limr/liml wall values, we dynamically 
	// scan every single placed piece to find the true bounding box of the track!
	var javaMaxr = -999999, javaMaxl = 999999;
	var javaMaxt = -999999, javaMaxb = 999999;
	
	if (nb === 0) {
		// Fallback size if the stage has literally 0 pieces
		javaMaxl = -4800; javaMaxr = 4800;
		javaMaxb = -4800; javaMaxt = 4800;
	} else {
		for(var i = 0; i < nb; i++) {
			var objX = -(obo[i].x * 10);
			var objZ = (obo[i].z * 10);
			if (objX > javaMaxr) javaMaxr = objX;
			if (objX < javaMaxl) javaMaxl = objX;
			if (objZ > javaMaxt) javaMaxt = objZ;
			if (objZ < javaMaxb) javaMaxb = objZ;
		}
	}
	
	// Add generous padding so the procedural scenery easily covers the entire track area!
	javaMaxr += 8000;
	javaMaxl -= 8000;
	javaMaxt += 8000;
	javaMaxb -= 8000;
	// ------------------------------------------

	var cgrnd = window.stageGroundColor || [150, 150, 150];
	
	function applyBuffers(radObj, verts, colors, indices, vCount, customNorms) {
		radObj.use32Int = vCount > 65535;
		
		var norms = customNorms;
		if (!norms) { // If custom normals aren't provided, fill with default Up-vectors
			norms = new Float32Array(vCount * 3);
			for(var i=0; i < vCount * 3; i+=3) norms[i+1] = 1.0; 
		}

		gl.deleteBuffer(radObj.vbuf); gl.deleteBuffer(radObj.cbuf); gl.deleteBuffer(radObj.ibuf); gl.deleteBuffer(radObj.nbuf);
		radObj.vbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, radObj.vbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
		radObj.cbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, radObj.cbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(colors), gl.STATIC_DRAW);
		radObj.nbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, radObj.nbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(norms), gl.STATIC_DRAW);
		radObj.ibuf = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, radObj.ibuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, radObj.use32Int ? new Uint32Array(indices) : new Uint16Array(indices), gl.STATIC_DRAW);
		
		radObj.ni = indices.length; radObj.mat = mat4.create(); radObj.loaded = 1; radObj.ownshade = true; radObj.texture = null;
	}

	// ========================================================
	// 1. GENERATE DETAILED GROUND POLYS
	// ========================================================
	var sx = javaMaxl, ncx = javaMaxr - javaMaxl;
	var sz = javaMaxb, ncz = javaMaxt - javaMaxb;
	var nrw = Math.floor(ncx / 1200) + 9, ncl = Math.floor(ncz / 1200) + 9;
	var sgpx = sx - 4800, sgpz = sz - 4800;

	var ogpx = new Int32Array(nrw * ncl * 8), ogpz = new Int32Array(nrw * ncl * 8);
	var pvr = new Float32Array(nrw * ncl * 8);
	var cgpx = new Int32Array(nrw * ncl), cgpz = new Int32Array(nrw * ncl);
	var pcv = new Float32Array(nrw * ncl);

	var rng = new URandom((nb + cgrnd[0] + cgrnd[1] + cgrnd[2]) * 1671);

	var i39 = 0, i40 = 0;
	for (var i41 = 0; i41 < nrw * ncl; i41++) {
		cgpx[i41] = sgpx + i39 * 1200 + Math.floor(rng.NextDouble() * 1000.0 - 500.0);
		cgpz[i41] = sgpz + i40 * 1200 + Math.floor(rng.NextDouble() * 1000.0 - 500.0);
		for (var o = 0; o < nb; o++) {
			var radX = (obo[o].bx - 15) * 10, radZ = (obo[o].bz - 15) * 10;
			var boxX = -obo[o].x * 10, boxZ = obo[o].z * 10;
			if (radX < radZ && Math.abs(cgpz[i41] - boxZ) < radZ) {
				while (Math.abs(cgpx[i41] - boxX) < radX) cgpx[i41] += Math.floor(rng.NextDouble() * radX * 2 - radX);
			} else if (radZ < radX && Math.abs(cgpx[i41] - boxX) < radX) {
				while (Math.abs(cgpz[i41] - boxZ) < radZ) cgpz[i41] += Math.floor(rng.NextDouble() * radZ * 2 - radZ);
			}
		}
		if (++i39 == nrw) { i39 = 0; i40++; }
	}

	for (var i43 = 0; i43 < nrw * ncl; i43++) {
		var f = 0.3 + 1.6 * rng.NextDouble();
		var base = i43 * 8;
		ogpx[base+0] = 0; ogpz[base+0] = Math.floor((100.0 + rng.NextDouble() * 760.0) * f);
		ogpx[base+1] = Math.floor((100.0 + rng.NextDouble() * 760.0) * 0.7071 * f); ogpz[base+1] = ogpx[base+1];
		ogpx[base+2] = Math.floor((100.0 + rng.NextDouble() * 760.0) * f); ogpz[base+2] = 0;
		ogpx[base+3] = Math.floor((100.0 + rng.NextDouble() * 760.0) * 0.7071 * f); ogpz[base+3] = -ogpx[base+3];
		ogpx[base+4] = 0; ogpz[base+4] = -Math.floor((100.0 + rng.NextDouble() * 760.0) * f);
		ogpx[base+5] = -Math.floor((100.0 + rng.NextDouble() * 760.0) * 0.7071 * f); ogpz[base+5] = ogpx[base+5];
		ogpx[base+6] = -Math.floor((100.0 + rng.NextDouble() * 760.0) * f); ogpz[base+6] = 0;
		ogpx[base+7] = -Math.floor((100.0 + rng.NextDouble() * 760.0) * 0.7071 * f); ogpz[base+7] = -ogpx[base+7];
		for (var i44 = 0; i44 < 8; i44++) {
			var i45 = i44 - 1; if (i45 == -1) i45 = 7;
			var i46 = i44 + 1; if (i46 == 8) i46 = 0;
			ogpx[base+i44] = Math.floor((Math.floor((ogpx[base+i45] + ogpx[base+i46]) / 2) + ogpx[base+i44]) / 2);
			ogpz[base+i44] = Math.floor((Math.floor((ogpz[base+i45] + ogpz[base+i46]) / 2) + ogpz[base+i44]) / 2);
			pvr[base+i44] = 1.1 + rng.NextDouble() * 0.8;
		}
		pcv[i43] = 0.97 + rng.NextDouble() * 0.03;
		if (pcv[i43] > 1.0) pcv[i43] = 1.0;
		if (rng.NextDouble() > rng.NextDouble()) pcv[i43] = 1.0;
	}

	// --- 1a. GENERATE CAMERA-TRACKING BASE FLOOR ---
	// i was considering getting rid of this entirely and just use skydom, however gpu fog needs something in real space to accurately work!
	window.proceduralBaseFloor = window.proceduralBaseFloor || newrad3D();
	var bVerts = [], bColors = [], bIndices = [];
	var bSize = 150000.0 * 0.1, bY = getY(251); 
	bVerts.push(-bSize, bY, -bSize, bSize, bY, -bSize, -bSize, bY, bSize, bSize, bY, bSize);
	for (var k=0; k<4; k++) bColors.push(0.0, 1.0, 0.0, 1.0); // Bakes G=1.0 for Ground Blend
	bIndices.push(0, 1, 2, 1, 3, 2);
	applyBuffers(window.proceduralBaseFloor, bVerts, bColors, bIndices, 4);
	
	for (var cIdx = 0; cIdx < window.groundChunks.length; cIdx++) {
		var oc = window.groundChunks[cIdx];
		if (oc.vbuf) gl.deleteBuffer(oc.vbuf);
		if (oc.cbuf) gl.deleteBuffer(oc.cbuf);
		if (oc.nbuf) gl.deleteBuffer(oc.nbuf);
		if (oc.ibuf) gl.deleteBuffer(oc.ibuf);
	}
	window.groundChunks = [];

	// --- 1b. GENERATE CHUNKED GROUND POLYS ---
	ground.loaded = 0; // Drawn via window.groundChunks instead
	if (window.stageHasPolys) {
		var CHUNK_CELLS = 6; // 6x6 grid cells per chunk (~576 tris each)
		var mixF = window.stagePolysMix !== -1 ? (window.stagePolysMix / 100.0 * 0.1) : 1.0;

		var numChunksX = Math.ceil(nrw / CHUNK_CELLS);
		var numChunksZ = Math.ceil(ncl / CHUNK_CELLS);

		for (var cz = 0; cz < numChunksZ; cz++) {
			for (var cxC = 0; cxC < numChunksX; cxC++) {
				var gVerts = [], gColors = [], gIndices = [], gVertCount = 0;
				var minWX = Infinity, maxWX = -Infinity, minWZ = Infinity, maxWZ = -Infinity;

				var xStart = cxC * CHUNK_CELLS, xEnd = Math.min(nrw, xStart + CHUNK_CELLS);
				var zStart = cz * CHUNK_CELLS, zEnd = Math.min(ncl, zStart + CHUNK_CELLS);

				for (var loop = 0; loop < 2; loop++) {
					for (var gz = zStart; gz < zEnd; gz++) {
						for (var gx = xStart; gx < xEnd; gx++) {
							var i = gz * nrw + gx;
							var pW = pcv[i] / (loop === 0 ? 2.0 : 1.0);
							var gW = (loop === 0 ? 1.0 : 0.0) / (loop === 0 ? 2.0 : 1.0);

							if (window.stagePolysMix !== -1) {
								var oldPW = pW;
								pW = oldPW * mixF;
								gW = gW + (oldPW * (1.0 - mixF));
							}

							var cxSum = 0, czSum = 0;
							var baseIdx = gVertCount;
							gVertCount += 9;

							// Reserve center slot, fill rim points, then fill center
							var ptsX = [], ptsZ = [];
							for (var j = 0; j < 8; j++) {
								var px = Math.floor((loop === 0 ? (ogpx[i * 8 + j] * pvr[i * 8 + j]) : ogpx[i * 8 + j]) + cgpx[i]);
								var pz = Math.floor((loop === 0 ? (ogpz[i * 8 + j] * pvr[i * 8 + j]) : ogpz[i * 8 + j]) + cgpz[i]);
								var wx = -px * 0.1, wz = pz * 0.1;
								ptsX[j] = wx; ptsZ[j] = wz;
								if (wx < minWX) minWX = wx; if (wx > maxWX) maxWX = wx;
								if (wz < minWZ) minWZ = wz; if (wz > maxWZ) maxWZ = wz;
								cxSum += wx; czSum += wz;
							}

							var gy = getY(250);
							gVerts.push(cxSum / 8, gy, czSum / 8);
							gColors.push(pW, gW, 0.0, 1.0);
							for (var k = 0; k < 8; k++) {
								gVerts.push(ptsX[k], gy, ptsZ[k]);
								gColors.push(pW, gW, 0.0, 1.0);
							}
							for (var k = 1; k < 8; k++) gIndices.push(baseIdx, baseIdx + k, baseIdx + k + 1);
							gIndices.push(baseIdx, baseIdx + 8, baseIdx + 1);
						}
					}
				}

				if (gIndices.length > 0) {
					var chunk = newrad3D();
					chunk.isGround = true;
					chunk.disableFog = false;
					chunk.cx = (minWX + maxWX) * 0.5;
					chunk.cz = (minWZ + maxWZ) * 0.5;
					var hx = (maxWX - minWX) * 0.5, hz = (maxWZ - minWZ) * 0.5;
					chunk.colrad = Math.sqrt(hx * hx + hz * hz);
					applyBuffers(chunk, gVerts, gColors, gIndices, gVertCount);
					window.groundChunks.push(chunk);
				}
			}
		}
	}

	// ========================================================
	// 2. GENERATE CLOUDS
	// ========================================================
	if (window.stageHasClouds) {
	var cVerts = [], cColors = [], cIndices = [], cVertCount = 0;
	var cRng = new URandom(73); 
	
	var pad = 7000;
	var cMinX = (javaMaxl / 20) - pad, cMaxX = (javaMaxr / 20) + pad;
	var cMinZ = (javaMaxb / 20) - pad, cMaxZ = (javaMaxt / 20) + pad;
	var noc = Math.floor(((cMaxX - cMinX) * (cMaxZ - cMinZ)) / 16666667);
	if (noc > 150) noc = 150; 
	if (noc < 20) noc = 20;   
	
	var clx = new Int32Array(noc), clz = new Int32Array(noc);
	var clay = new Int32Array(noc * 3 * 12), clax = new Int32Array(noc * 3 * 12), claz = new Int32Array(noc * 3 * 12);
	var clc = new Float32Array(noc * 2 * 6 * 3);

	for (var i = 0; i < noc; i++) {
		clx[i] = Math.floor(cMinX + (cMaxX - cMinX) * cRng.NextDouble());
		clz[i] = Math.floor(cMinZ + (cMaxZ - cMinZ) * cRng.NextDouble());
		var f = 0.25 + cRng.NextDouble() * 1.25;
		
		var setPoint = function(idx, mA, mB, nA, nB) {
			var f92 = (200.0 + cRng.NextDouble() * 700.0) * f;
			clax[i*36+idx] = Math.floor(f92 * mA) * (nA ? -1 : 1);
			claz[i*36+idx] = Math.floor(f92 * mB) * (nB ? -1 : 1);
			clay[i*36+idx] = Math.floor((25.0 - cRng.NextDouble() * 50.0) * f);
		};
		setPoint(0, 0.3826, 0.9238, 0, 0); setPoint(1, 0.7071, 0.7071, 0, 0); setPoint(2, 0.9238, 0.3826, 0, 0);
		setPoint(3, 0.9238, 0.3826, 0, 1); setPoint(4, 0.7071, 0.7071, 0, 1); setPoint(5, 0.3826, 0.9238, 0, 1);
		setPoint(6, 0.3826, 0.9238, 1, 1); setPoint(7, 0.7071, 0.7071, 1, 1); setPoint(8, 0.9238, 0.3826, 1, 1);
		setPoint(9, 0.9238, 0.3826, 1, 0); setPoint(10, 0.7071, 0.7071, 1, 0); setPoint(11, 0.3826, 0.9238, 1, 0);

		for (var j = 0; j < 12; j++) {
			var prev = j - 1; if (prev == -1) prev = 11;
			var next = j + 1; if (next == 12) next = 0;
			clax[i*36+j] = Math.floor((Math.floor((clax[i*36+prev] + clax[i*36+next]) / 2) + clax[i*36+j]) / 2);
			clay[i*36+j] = Math.floor((Math.floor((clay[i*36+prev] + clay[i*36+next]) / 2) + clay[i*36+j]) / 2);
			claz[i*36+j] = Math.floor((Math.floor((claz[i*36+prev] + claz[i*36+next]) / 2) + claz[i*36+j]) / 2);
		}

		for (var j = 0; j < 12; j++) {
			clax[i*36+12+j] = Math.floor(clax[i*36+j] * (1.2 + 0.6 * cRng.NextDouble()));
			claz[i*36+12+j] = Math.floor(claz[i*36+j] * (1.2 + 0.6 * cRng.NextDouble()));
			clay[i*36+12+j] = Math.floor(clay[i*36+j] - 100.0 * cRng.NextDouble());
			clax[i*36+24+j] = Math.floor(clax[i*36+12+j] * (1.1 + 0.3 * cRng.NextDouble()));
			claz[i*36+24+j] = Math.floor(claz[i*36+12+j] * (1.1 + 0.3 * cRng.NextDouble()));
			clay[i*36+24+j] = Math.floor(clay[i*36+12+j] - 240.0 * cRng.NextDouble());
		}

		for (var j = 0; j < 12; j++) {
			var prev = j - 1; if (prev == -1) prev = 11;
			var next = j + 1; if (next == 12) next = 0;
			clay[i*36+12+j] = Math.floor((Math.floor((clay[i*36+12+prev] + clay[i*36+12+next]) / 2) + clay[i*36+12+j]) / 2);
			clay[i*36+24+j] = Math.floor((Math.floor((clay[i*36+24+prev] + clay[i*36+24+next]) / 2) + clay[i*36+24+j]) / 2);
		}

		for (var j = 0; j < 6; j++) {
			var d = cRng.NextDouble(), d102 = cRng.NextDouble();
			// Bake the Brightness Multiplier Weight!
			clc[i*12 + j*2 + 0] = (1.0 + 0.05 * d);
			clc[i*12 + j*2 + 1] = (1.05 + 0.05 * d102);
		}
	}

	function pushCloudPoly(pts, brightness) {
		var baseIdx = cVertCount;
		for (var k = 0; k < pts.length; k++) {
			cVerts.push(-pts[k][0] * 0.1, getY(pts[k][1]), pts[k][2] * 0.1); 
			cColors.push(brightness, brightness, brightness, 1.0);
			cVertCount++;
		}
		for (var k = 1; k < pts.length - 1; k++) cIndices.push(baseIdx, baseIdx + k, baseIdx + k + 1);
	}

	var cHeight = window.stageCloudsHeight || 0;

	for (var i = 0; i < noc; i++) {
		var px = new Int32Array(36), py = new Int32Array(36), pz = new Int32Array(36);
		for (var j = 0; j < 3; j++) {
			for (var k = 0; k < 12; k++) {
				px[j * 12 + k] = (clax[i*36 + j*12 + k] + clx[i]) * 20;
				py[j * 12 + k] = (clay[i*36 + j*12 + k] + cHeight - 250) * 20 + 250; 
				pz[j * 12 + k] = (claz[i*36 + j*12 + k] + clz[i]) * 20;
			}
		}
		for (var pass = 0; pass < 2; pass++) {
			for (var j = 0; j < 12; j++) {
				var brightness = clc[i*12 + Math.floor(j/2)*2 + pass];
				var pts = [];
				for (var k = 0; k < 6; k++) {
					var l = 0, m = pass === 0 ? 1 : 0;
					if (k == 0) l = j;
					if (k == 1) { l = j + 1; if (l >= 12) l -= 12; }
					if (k == 2) { l = j + 2; if (l >= 12) l -= 12; }
					if (k == 3) { l = j + 2; if (l >= 12) l -= 12; m = pass === 0 ? 2 : 1; }
					if (k == 4) { l = j + 1; if (l >= 12) l -= 12; m = pass === 0 ? 2 : 1; }
					if (k == 5) { l = j; m = pass === 0 ? 2 : 1; }
					pts.push([px[m * 12 + l], py[m * 12 + l], pz[m * 12 + l]]);
				}
				pushCloudPoly(pts, brightness);
			}
		}
		var pts = [];
		for (var j = 0; j < 12; j++) pts.push([px[j], py[j], pz[j]]);
		pushCloudPoly(pts, 1.0);
	}
	proceduralClouds.disableFog = true;
	applyBuffers(proceduralClouds, cVerts, cColors, cIndices, cVertCount);
	} else {
		proceduralClouds.loaded = 0;
	}

	// ========================================================
	// 3. GENERATE MOUNTAINS
	// ========================================================
	if (window.stageHasMountains) {
	var mVerts = [], mColors = [], mIndices = [], mVertCount = 0;
	var mRng = new URandom(73); 
	var nmt = Math.floor(20.0 + 10.0 * mRng.NextDouble()); 
	var i170 = Math.floor((javaMaxl + javaMaxr) / 60);
	var i171 = Math.floor((javaMaxb + javaMaxt) / 60);
	var i172 = Math.floor(Math.max(javaMaxr - javaMaxl, javaMaxt - javaMaxb) / 60);
	
	var mrd = new Int32Array(nmt), nmv = new Int32Array(nmt);
	var mtx = [], mty = [], mtz = [], mtc = [], ais = new Int32Array(nmt), is173 = new Int32Array(nmt);

	for (var i174 = 0; i174 < nmt; i174++) {
		var i175, f, f176;
		ais[i174] = Math.floor(10000.0 + mRng.NextDouble() * 10000.0);
		var i177 = Math.floor(mRng.NextDouble() * 360.0);
		if (mRng.NextDouble() > mRng.NextDouble()) {
			f = 0.2 + mRng.NextDouble() * 0.35; f176 = 0.2 + mRng.NextDouble() * 0.35;
			nmv[i174] = Math.floor(f * (24.0 + 16.0 * mRng.NextDouble()));
			i175 = Math.floor(85.0 + 10.0 * mRng.NextDouble());
		} else {
			f = 0.3 + mRng.NextDouble() * 1.1; f176 = 0.2 + mRng.NextDouble() * 0.35;
			nmv[i174] = Math.floor(f * (12.0 + 8.0 * mRng.NextDouble()));
			i175 = Math.floor(104.0 - 10.0 * mRng.NextDouble());
		}
		mtx[i174] = new Int32Array(nmv[i174] * 2); mty[i174] = new Int32Array(nmv[i174] * 2); mtz[i174] = new Int32Array(nmv[i174] * 2); mtc[i174] = [];
		
		for (var i178 = 0; i178 < nmv[i174]; i178++) {
			mtc[i174][i178] = [0,0,0];
			mtx[i174][i178] = Math.floor((i178 * 500 + (mRng.NextDouble() * 800.0 - 400.0) - 250 * (nmv[i174] - 1)) * f);
			mtx[i174][i178 + nmv[i174]] = mtx[i174][i178];
			mtx[i174][nmv[i174]] = Math.floor(mtx[i174][0] - (100.0 + mRng.NextDouble() * 600.0) * f);
			mtx[i174][nmv[i174] * 2 - 1] = Math.floor(mtx[i174][nmv[i174] - 1] + (100.0 + mRng.NextDouble() * 600.0) * f);
			if (i178 == 0 || i178 == nmv[i174] - 1) mty[i174][i178] = Math.floor((-400.0 - 1200.0 * mRng.NextDouble()) * f176 + 250);
			if (i178 == 1 || i178 == nmv[i174] - 2) mty[i174][i178] = Math.floor((-1000.0 - 1450.0 * mRng.NextDouble()) * f176 + 250);
			if (i178 > 1 && i178 < nmv[i174] - 2) mty[i174][i178] = Math.floor((-1600.0 - 1700.0 * mRng.NextDouble()) * f176 + 250);
			mty[i174][i178 + nmv[i174]] = 250 - 70;
			mtz[i174][i178] = i171 + i172 + ais[i174]; mtz[i174][i178 + nmv[i174]] = mtz[i174][i178];
			
			// Bake the Raw Mountain Color Weight!
			var f179 = 0.5 + mRng.NextDouble() * 0.5;
			mtc[i174][i178][0] = 170.0 * f179;
			mtc[i174][i178][1] = i175 * f179;
		}
		for (var i180 = 1; i180 < nmv[i174] - 1; i180++) {
			mty[i174][i180] = Math.floor((Math.floor((mty[i174][i180 - 1] + mty[i174][i180 + 1]) / 2) + mty[i174][i180]) / 2);
		}
		var cos = Math.cos(i177 * Math.PI / 180), sin = Math.sin(i177 * Math.PI / 180);
		for (var idx = 0; idx < nmv[i174] * 2; idx++) {
			var xptmp = mtx[i174][idx];
			mtx[i174][idx] = Math.floor(i170 + ((xptmp - i170) * cos - (mtz[i174][idx] - i171) * sin));
			mtz[i174][idx] = Math.floor(i171 + ((xptmp - i170) * sin + (mtz[i174][idx] - i171) * cos));
		}
		is173[i174] = 0;
	}
	for (var i183 = 0; i183 < nmt; i183++) {
		for (var i184 = i183 + 1; i184 < nmt; i184++) {
			if (ais[i183] < ais[i184]) is173[i183]++; else is173[i184]++;
		}
		mrd[is173[i183]] = i183;
	}

	for (var i = 0; i < nmt; i++) {
		var mx = new Int32Array(nmv[mrd[i]] * 2), my = new Int32Array(nmv[mrd[i]] * 2), mz = new Int32Array(nmv[mrd[i]] * 2);
		for (var j = 0; j < nmv[mrd[i]] * 2; j++) {
			mx[j] = mtx[mrd[i]][j] * 30;
			my[j] = (mty[mrd[i]][j] - 250 + 70) * 30 + 250;
			mz[j] = mtz[mrd[i]][j] * 30;
		}
		for (var j = 0; j < nmv[mrd[i]] - 1; j++) {
			var rawR = mtc[mrd[i]][j][0];
			var rawG = mtc[mrd[i]][j][1];
			
			var baseIdx = mVertCount;
			for (var k = 0; k < 4; k++) {
				var l = k + j;
				if (k == 2) l = j + nmv[mrd[i]] + 1;
				if (k == 3) l = j + nmv[mrd[i]];
				mVerts.push(-mx[l] * 0.1, getY(my[l]), mz[l] * 0.1);
				mColors.push(rawR / 255, rawG / 255, 0.0, 0.5); // A=0.5 triggers the 50% Mix in the Shader!
				mVertCount++;
			}
			mIndices.push(baseIdx, baseIdx+1, baseIdx+2, baseIdx, baseIdx+2, baseIdx+3);
		}
	}
	proceduralMountains.disableFog = true;
	applyBuffers(proceduralMountains, mVerts, mColors, mIndices, mVertCount);
	} else {
		proceduralMountains.loaded = 0;
	}

	// ========================================================
	// 4. GENERATE SKYDOM (The True V-Wedge Illusion)
	// ========================================================
	var sVerts = [], sColors = [], sNorms = [], sIndices = [], sVertCount = 0;

	// --- TWEAKABLE SKY & FOG VARIABLES ---
	var skyDarkR = 0.985; 
	var skyDarkG = 0.985;
	var skyDarkB = 0.985; 
	var fogMixRatio = 0.40;
	var fogStartHeight = -400.0; // Negative goes UP. Higher (-800) = Overcast. Lower (-50) = Fog hugs the horizon.
	
	var skyDarkSpread = 3500.0; // Lower = Darkens higher up. Higher = Darkens closer to the horizon.
	// -------------------------------------
	
	// --- DYNAMIC WEATHER SCALING ---
	var baselineDist = 20700.0;
	var heightScale = 0.07; 
	
	// Calculate how high the fog wants to climb
	var fogStartHeight = -100.0 - ((baselineDist - fogdist) * heightScale); 
	
	// FIX: Cap the fog so it can NEVER climb past the pure sky layer!
	// The pure sky anchor is located at -1000 (skyBaseHeight - 700).
	// We use Math.max because negative numbers go UP, so we prevent it from being "more negative" than -1000!
	fogStartHeight = Math.max(fogStartHeight, -150.0);
	// -------------------------------------

	function pushSkyWedge(y1, z1, y2, z2, l1, l2) {
		var baseIdx = sVertCount;
		var W = 5000.0; // Ultra-wide flat plane to cover the screen entirely, NO CORNERS!
		
		// Single ultra-wide front-facing plane (The "V" Curtain)
		sVerts.push(
			-W*0.1, y1*-0.1, z1*0.1,  
			 W*0.1, y1*-0.1, z1*0.1,  
			-W*0.1, y2*-0.1, z2*0.1,  
			 W*0.1, y2*-0.1, z2*0.1
		);
		sColors.push(l1.skyM[0], l1.skyM[1], l1.skyM[2], 1.0, 
					 l1.skyM[0], l1.skyM[1], l1.skyM[2], 1.0, 
					 l2.skyM[0], l2.skyM[1], l2.skyM[2], 1.0, 
					 l2.skyM[0], l2.skyM[1], l2.skyM[2], 1.0);
		sNorms.push(l1.fogW, l1.grndW, 0.0,
					l1.fogW, l1.grndW, 0.0,
					l2.fogW, l2.grndW, 0.0,
					l2.fogW, l2.grndW, 0.0);
		sIndices.push(baseIdx, baseIdx+1, baseIdx+2, baseIdx+1, baseIdx+3, baseIdx+2);
		sVertCount += 4;
	}

	var layers = [];
	
	// Zenith Layer (Top of the "V")
	var zR = Math.pow(skyDarkR, 19), zG = Math.pow(skyDarkG, 19), zB = Math.pow(skyDarkB, 19);
	layers.push({ y: -500.0, z: -500.0, skyM: [zR, zG, zB], fogW: 0.0, grndW: 0.0 });

	// --- 1. FIXED SKY DARKENING ---
	// Uses a fixed baseline (-300) so the dark zenith never moves, regardless of weather!
	var skyBaseHeight = -1400.0; 

	for (var i = 19; i >= 1; --i) {
		var oY = skyBaseHeight - i * 70, oZ = skyDarkSpread; 
		var dist = Math.sqrt(oY*oY + oZ*oZ);
		var sR = Math.pow(skyDarkR, i), sG = Math.pow(skyDarkG, i), sB = Math.pow(skyDarkB, i);
		layers.push({ y: (oY/dist)*100, z: (oZ/dist)*100, skyM: [sR, sG, sB], fogW: 0.0, grndW: 0.0 });
	}

	// Pure Sky Anchor (The barrier between the dark zenith and the fog)
	var oY = skyBaseHeight, oZ = skyDarkSpread; 
	var dist = Math.sqrt(oY*oY + oZ*oZ);
	layers.push({ y: (oY/dist)*100, z: (oZ/dist)*100, skyM: [1.0, 1.0, 1.0], fogW: 0.0, grndW: 0.0 });

	// --- 2. DYNAMIC FOG MIXING ---
	// Uses 'fogStartHeight'. When fog gets thicker, this layer rises up, 
	// organically filling the gap between the horizon and the fixed Zenith!
	for (var i = 0; i < 16; ++i) {
		var oY2 = fogStartHeight, oZ2 = (fogdist / 2.5) * (i + 1);
		var dist2 = Math.sqrt(oY2*oY2 + oZ2*oZ2);
		var sW = Math.pow(fogMixRatio, i + 1);
		var fW = 1.0 - sW;
		layers.push({ y: (oY2/dist2)*100, z: (oZ2/dist2)*100, skyM: [sW, sW, sW], fogW: fW, grndW: 0.0 });
	}



	
	// Nadir (Pulled massively behind/below the camera to close the bottom of the "V")
	layers.push({ y: 0.0, z: 100.0, skyM: [0,0,0], fogW: 1.0, grndW: 0.0 }); 
	layers.push({ y: 500.0, z: -500.0, skyM: [0,0,0], fogW: 1.0, grndW: 0.0 }); 

	for (var i = 0; i < layers.length - 1; ++i) {
		pushSkyWedge(layers[i].y, layers[i].z, layers[i+1].y, layers[i+1].z, layers[i], layers[i+1]);
	}

	skydom.disableFog = true; 
	applyBuffers(skydom, sVerts, sColors, sIndices, sVertCount, sNorms);
}






function createProceduralWheel(w, rims, gwgr) {
	var mesh = newrad3D();
	mesh.isLegacyRad = true;
	mesh.hasEdges = true;
	mesh.ownlight = true;
	mesh.alpha = 0;

	var verts = [], norms = [], colors = [], indices = [], edges = [];
	var vIndex = 0;

	var segs = window.WHEEL_SEGMENTS || 6;
	
	var physicsRadius = w.height * 1.3; 
	var R = physicsRadius / Math.cos(Math.PI / segs); 
	var hw = Math.abs(w.width) * 4.0;
	var rimR = rims.size * 0.1;
	var depthRatio = rims.depth * 0.1;
	var sizeRatio = rims.size * 0.1;
	
	if (sizeRatio > 0) {
		if (depthRatio / sizeRatio > 41.0) depthRatio = sizeRatio * 41.0;
		if (depthRatio / sizeRatio < -25.0) depthRatio = -sizeRatio * 25.0;
	}
	
	var hubX = depthRatio * Math.abs(w.width); 

	var isLeft = (w.width < 0);
	var signX = isLeft ? -1 : 1;

	var tCol = [gwgr / 255, gwgr / 255, gwgr / 255, 1.0];
	var rCol = [rims.r / 255, rims.g / 255, rims.b / 255, 1.0];
	var darkTire = [tCol[0] * 0.8, tCol[1] * 0.8, tCol[2] * 0.8, 1.0];

	function addFace(points, col, addOutline) {
		if (points.length < 3) return;
		
		var pts = points.map(p => [p[0] * signX, p[1], p[2]]);
		if (isLeft) pts.reverse();

		var p1 = pts[0], p2 = pts[1], p3 = pts[2];
		var nx = (p2[1]-p1[1])*(p3[2]-p1[2]) - (p2[2]-p1[2])*(p3[1]-p1[1]);
		var ny = (p2[2]-p1[2])*(p3[0]-p1[0]) - (p2[0]-p1[0])*(p3[2]-p1[2]);
		var nz = (p2[0]-p1[0])*(p3[1]-p1[1]) - (p2[1]-p1[1])*(p3[0]-p1[0]);
		var len = Math.sqrt(nx*nx + ny*ny + nz*nz);
		if(len > 0) { nx/=len; ny/=len; nz/=len; } else { ny=1; nx=0; nz=0; }

		var startIdx = vIndex;
		for(var i = 0; i < pts.length; i++) {
			verts.push(pts[i][0], pts[i][1], pts[i][2]);
			norms.push(nx, ny, nz);
			colors.push(col[0], col[1], col[2], col[3]);
			vIndex++;
		}

		for (var i = 1; i < pts.length - 1; i++) {
			indices.push(startIdx, startIdx + i, startIdx + i + 1);
		}

		// We only push EDGES here, no colors!
		if (addOutline === true) {
			for (var i = 0; i < pts.length; i++) {
				edges.push(startIdx + i, startIdx + ((i + 1) % pts.length));
			}
		} else if (Array.isArray(addOutline)) {
			for (var i = 0; i < pts.length; i++) {
				if (addOutline[i]) {
					edges.push(startIdx + i, startIdx + ((i + 1) % pts.length));
				}
			}
		}
	}

	var ringOut = [], ringIn = [], ringRim = [];
	var cIn = [-hw, 0, 0];
	var cOut = [hubX, 0, 0]; 

	for (var i = 0; i < segs; i++) {
		var theta = (i * Math.PI * 2 / segs) + (Math.PI / segs);
		var cy = R * Math.cos(theta), cz = R * Math.sin(theta);
		var ry = rimR * Math.cos(theta), rz = rimR * Math.sin(theta);
		ringIn.push([-hw, cy, cz]);
		ringOut.push([hw, cy, cz]);
		ringRim.push([hw, ry, rz]);
	}

	for (var i = 0; i < segs; i++) {
		var n1 = i, n2 = (i + 1) % segs;
		addFace([ringIn[n2], ringOut[n2], ringOut[n1], ringIn[n1]], tCol, false);
		addFace([ringOut[n2], ringRim[n2], ringRim[n1], ringOut[n1]], tCol, [false, true, false, true]);
		addFace([ringIn[n1], cIn, ringIn[n2]], darkTire, false);
		addFace([ringRim[n2], cOut, ringRim[n1]], rCol, true);
	}

	// --- THE FIX: PERFECT PARALLEL EDGE COLOR BUFFER ---
	// We create a perfectly sized array of pure black that perfectly matches the vertex count!
	var darkColors = new Float32Array(colors.length);
	for (var i = 0; i < colors.length; i += 4) {
		darkColors[i] = 0.0;
		darkColors[i + 1] = 0.0;
		darkColors[i + 2] = 0.0;
		darkColors[i + 3] = 1.0;
	}

	mesh.vbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
	mesh.nbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, mesh.nbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(norms), gl.STATIC_DRAW);
	mesh.cbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, mesh.cbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(colors), gl.STATIC_DRAW);
	mesh.ibuf = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.ibuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
	mesh.edgebuf = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.edgebuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(edges), gl.STATIC_DRAW);
	
	// Bind the perfectly aligned darkColors array
	mesh.edgeColorBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, mesh.edgeColorBuf); gl.bufferData(gl.ARRAY_BUFFER, darkColors, gl.STATIC_DRAW);

	mesh.ni = indices.length;
	mesh.edgeCount = edges.length;
	mesh.loaded = 1;
	return mesh;
}



function updateMenuWheels(cIdx) {
	var cRad = carobj[cIdx];
	if (!whl[cIdx]) whl[cIdx] = [];
	if (!whl[cIdx].legacyWheels) whl[cIdx].legacyWheels = [];

	if (cRad.visualWheels) {
		for (var w = 0; w < cRad.visualWheels.length; w++) {
			var vw = cRad.visualWheels[w].def;
			if (!whl[cIdx].legacyWheels[w]) whl[cIdx].legacyWheels[w] = { mat: mat4.create() };
			var lW = whl[cIdx].legacyWheels[w];
			
			lW.x = cRad.x + (vw.x * cRad.mat[0]) - (vw.y * cRad.mat[4]) + (vw.z * cRad.mat[8]);
			lW.y = cRad.y + (vw.x * cRad.mat[1]) - (vw.y * cRad.mat[5]) + (vw.z * cRad.mat[9]);
			lW.z = cRad.z + (vw.x * cRad.mat[2]) - (vw.y * cRad.mat[6]) + (vw.z * cRad.mat[10]);

			// Just copy the car's matrix! No 90-degree Y rotation is needed because 
			// the procedural wheels are natively modeled facing forward.
			for (var k = 0; k < 12; k++) lW.mat[k] = cRad.mat[k];
		}
	} else {
		// Standard 4 wheels for menu (Requires 90-deg rotation because tiredisk.rad axle is on Z axis)
		whl[cIdx][0].x = (cRad.x - (wlx[cIdx][0] * cRad.mat[0]) - (wly[cIdx][0] * cRad.mat[4]) + (wlz[cIdx][0] * cRad.mat[8]));
		whl[cIdx][0].y = (cRad.y - (wlx[cIdx][0] * cRad.mat[1]) - (wly[cIdx][0] * cRad.mat[5]) + (wlz[cIdx][0] * cRad.mat[9]));
		whl[cIdx][0].z = (cRad.z - (wlx[cIdx][0] * cRad.mat[2]) - (wly[cIdx][0] * cRad.mat[6]) + (wlz[cIdx][0] * cRad.mat[10]));
		whl[cIdx][0].mat = mat4.create();
		for (var k = 0; k < 12; k++) whl[cIdx][0].mat[k] = cRad.mat[k];
		mat4.rotate(whl[cIdx][0].mat, whl[cIdx][0].mat, (90 * (Math.PI / 180)), [0, 1, 0]);

		whl[cIdx][1].x = (cRad.x + (wlx[cIdx][0] * cRad.mat[0]) - (wly[cIdx][0] * cRad.mat[4]) + (wlz[cIdx][0] * cRad.mat[8]));
		whl[cIdx][1].y = (cRad.y + (wlx[cIdx][0] * cRad.mat[1]) - (wly[cIdx][0] * cRad.mat[5]) + (wlz[cIdx][0] * cRad.mat[9]));
		whl[cIdx][1].z = (cRad.z + (wlx[cIdx][0] * cRad.mat[2]) - (wly[cIdx][0] * cRad.mat[6]) + (wlz[cIdx][0] * cRad.mat[10]));
		whl[cIdx][1].mat = mat4.create();
		for (var k = 0; k < 12; k++) whl[cIdx][1].mat[k] = cRad.mat[k];
		mat4.rotate(whl[cIdx][1].mat, whl[cIdx][1].mat, (-90 * (Math.PI / 180)), [0, 1, 0]);

		whl[cIdx][2].x = (cRad.x - (wlx[cIdx][1] * cRad.mat[0]) - (wly[cIdx][1] * cRad.mat[4]) + (wlz[cIdx][1] * cRad.mat[8]));
		whl[cIdx][2].y = (cRad.y - (wlx[cIdx][1] * cRad.mat[1]) - (wly[cIdx][1] * cRad.mat[5]) + (wlz[cIdx][1] * cRad.mat[9]));
		whl[cIdx][2].z = (cRad.z - (wlx[cIdx][1] * cRad.mat[2]) - (wly[cIdx][1] * cRad.mat[6]) + (wlz[cIdx][1] * cRad.mat[10]));
		whl[cIdx][2].mat = mat4.create();
		for (var k = 0; k < 12; k++) whl[cIdx][2].mat[k] = cRad.mat[k];
		mat4.rotate(whl[cIdx][2].mat, whl[cIdx][2].mat, (90 * (Math.PI / 180)), [0, 1, 0]);

		whl[cIdx][3].x = (cRad.x + (wlx[cIdx][1] * cRad.mat[0]) - (wly[cIdx][1] * cRad.mat[4]) + (wlz[cIdx][1] * cRad.mat[8]));
		whl[cIdx][3].y = (cRad.y + (wlx[cIdx][1] * cRad.mat[1]) - (wly[cIdx][1] * cRad.mat[5]) + (wlz[cIdx][1] * cRad.mat[9]));
		whl[cIdx][3].z = (cRad.z + (wlx[cIdx][1] * cRad.mat[2]) - (wly[cIdx][1] * cRad.mat[6]) + (wlz[cIdx][1] * cRad.mat[10]));
		whl[cIdx][3].mat = mat4.create();
		for (var k = 0; k < 12; k++) whl[cIdx][3].mat[k] = cRad.mat[k];
		mat4.rotate(whl[cIdx][3].mat, whl[cIdx][3].mat, (-90 * (Math.PI / 180)), [0, 1, 0]);
	}
}