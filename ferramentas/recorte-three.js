// O pedaço do three.js que o jogo usa. `ferramentas/recortar.sh` empacota só isto em vendor/three.js.
export {
  // renderização
  WebGLRenderer, WebGLRenderTarget, PMREMGenerator, Scene, PerspectiveCamera, OrthographicCamera,
  DirectionalLight, HemisphereLight,
  // objetos e formas
  Group, Mesh, InstancedMesh, BufferGeometry, BufferAttribute, Float32BufferAttribute,
  PlaneGeometry, CircleGeometry, CylinderGeometry, LatheGeometry, SphereGeometry, TorusGeometry,
  BoxGeometry, ExtrudeGeometry, TubeGeometry, Shape, Path, CatmullRomCurve3,
  // materiais e texturas
  MeshStandardMaterial, MeshBasicMaterial, MeshDepthMaterial, ShaderMaterial, DataTexture, ShaderChunk,
  // contas
  Vector2, Vector3, Vector4, Matrix4, Quaternion, Euler, Color, Raycaster, Plane, MathUtils,
  // constantes
  SRGBColorSpace, NoColorSpace, LinearSRGBColorSpace, RepeatWrapping, ClampToEdgeWrapping,
  NearestFilter, LinearFilter, LinearMipmapLinearFilter, UnsignedByteType, HalfFloatType, FloatType, RGBAFormat,
  PCFShadowMap, NeutralToneMapping, ACESFilmicToneMapping, AgXToneMapping, NoToneMapping,
  DoubleSide, FrontSide, BackSide, AdditiveBlending, NormalBlending, MultiplyBlending, RGBADepthPacking,
} from 'three';
