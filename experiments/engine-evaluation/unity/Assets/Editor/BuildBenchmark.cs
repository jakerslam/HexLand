// Unverified editor adapter. Copy generated-fbx into Assets/Generated before opening.
using System;
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
[Serializable] public class Placement { public string asset; public float x,y,z,size; }
[Serializable] public class PlacementList { public Placement[] instances; }
public static class BuildBenchmark {
 [MenuItem("HexLand/Build benchmark scene")]
 public static void Build() {
  const string dir="Assets/Generated/";
  var data=JsonUtility.FromJson<PlacementList>(File.ReadAllText(dir+"placements.json"));
  var scene=EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);
  var terrain=AssetDatabase.LoadAssetAtPath<GameObject>(dir+"terrain.fbx");
  if (!terrain) throw new Exception("Import generated FBX files first.");
  PrefabUtility.InstantiatePrefab(terrain);
  foreach(var p in data.instances) {
   var prefab=AssetDatabase.LoadAssetAtPath<GameObject>(dir+p.asset+".fbx");
   if(!prefab) continue;
   var holder=new GameObject(p.asset);
   var instance=(GameObject)PrefabUtility.InstantiatePrefab(prefab);
   instance.transform.SetParent(holder.transform,false);
   var renderers=instance.GetComponentsInChildren<Renderer>();
   if(renderers.Length==0) continue;
   var bounds=renderers[0].bounds;
   foreach(var r in renderers) bounds.Encapsulate(r.bounds);
   var factor=p.size/Mathf.Max(.001f,bounds.size.x,bounds.size.y,bounds.size.z);
   instance.transform.position-=new Vector3(bounds.center.x,bounds.min.y,bounds.center.z);
   holder.transform.localScale=Vector3.one*factor;
   holder.transform.position=new Vector3(p.x,p.z,p.y);
  }
  var sun=new GameObject("Sun").AddComponent<Light>();
  sun.type=LightType.Directional;sun.intensity=2.1f;sun.transform.rotation=Quaternion.Euler(45,-30,0);
  var camera=new GameObject("Camera").AddComponent<Camera>();
  camera.transform.position=new Vector3(10,15,-13);camera.transform.LookAt(Vector3.zero);
  camera.orthographic=true;camera.orthographicSize=9;
  EditorSceneManager.SaveScene(scene,"Assets/Benchmark.unity");
 }
}
