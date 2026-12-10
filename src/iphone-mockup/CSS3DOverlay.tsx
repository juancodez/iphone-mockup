import { useEffect, useRef } from "react";
import { useThree, useFrame } from "@react-three/fiber";
import { Scene as ThreeScene, Vector3, Quaternion } from "three";
import { CSS3DRenderer, CSS3DObject } from "three/addons/renderers/CSS3DRenderer.js";
import type { Mesh } from "three";

/**
 * Renders a live iframe in 3D space, pinned to the world transform of `targetRef`.
 * Uses CSS3DRenderer stacked over the WebGL canvas, sharing the same R3F camera.
 */
export function CSS3DOverlay({
  targetRef,
  url,
}: {
  targetRef: React.MutableRefObject<Mesh | null>;
  url: string;
}) {
  const { camera, gl, size } = useThree();
  const rendererRef = useRef<CSS3DRenderer | null>(null);
  const sceneRef = useRef<ThreeScene>(new ThreeScene());
  const objectRef = useRef<CSS3DObject | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  // Mount: create iframe + CSS3DObject + renderer + attach to DOM
  useEffect(() => {
    // Screen dims (world units) must match Scene.tsx SCREEN_W/SCREEN_H
    const SCREEN_W = 2.76;
    const SCREEN_H = 6.48;
    const IFRAME_PX_W = 420;
    const IFRAME_PX_H = Math.round(IFRAME_PX_W * (SCREEN_H / SCREEN_W));

    const iframe = document.createElement("iframe");
    iframe.style.width = `${IFRAME_PX_W}px`;
    iframe.style.height = `${IFRAME_PX_H}px`;
    iframe.style.border = "0";
    iframe.style.background = "#000";
    iframe.style.pointerEvents = "auto";
    iframe.src = url;
    iframeRef.current = iframe;

    const object = new CSS3DObject(iframe);
    // Negative X scale flips horizontally to counter CSS3DRenderer's mirror
    // when viewing the +Z face of a plane whose matrix we copied from WebGL.
    const SCALE = SCREEN_W / IFRAME_PX_W;
    object.scale.set(-SCALE, SCALE, SCALE);
    objectRef.current = object;
    sceneRef.current.add(object);

    const renderer = new CSS3DRenderer();
    renderer.setSize(size.width, size.height);
    const dom = renderer.domElement;
    dom.style.position = "absolute";
    dom.style.top = "0";
    dom.style.left = "0";
    dom.style.pointerEvents = "none"; // let WebGL get drag events; iframe re-enables for itself
    gl.domElement.parentElement?.appendChild(dom);
    rendererRef.current = renderer;

    return () => {
      dom.remove();
      sceneRef.current.remove(object);
      iframeRef.current = null;
      objectRef.current = null;
      rendererRef.current = null;
    };
  }, [gl, size.width, size.height]);

  // Update iframe URL when it changes
  useEffect(() => {
    if (iframeRef.current && url) iframeRef.current.src = url;
  }, [url]);

  // Resize with canvas
  useEffect(() => {
    rendererRef.current?.setSize(size.width, size.height);
  }, [size.width, size.height]);

  // Each frame: copy target mesh world transform → CSS3DObject + render
  useFrame(() => {
    const target = targetRef.current;
    const object = objectRef.current;
    const renderer = rendererRef.current;
    if (!target || !object || !renderer) return;

    target.updateWorldMatrix(true, false);
    const pos = new Vector3();
    const quat = new Quaternion();
    const scale = new Vector3();
    target.matrixWorld.decompose(pos, quat, scale);

    object.position.copy(pos);
    object.quaternion.copy(quat);
    // Keep our own scale (plane size / iframe pixel size, negative X to un-mirror)

    renderer.render(sceneRef.current, camera);
  });

  return null;
}
