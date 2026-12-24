"""Capture native standard-map views. Start run-bridge.sh before running."""
import argparse, pathlib, subprocess, time, shutil, json, hashlib, os
root=pathlib.Path(__file__).resolve().parent
parser=argparse.ArgumentParser()
parser.add_argument('--unreal',default='/Users/Shared/Epic Games/UE_5.9/Engine/Binaries/Mac/UnrealEditor.app/Contents/MacOS/UnrealEditor')
parser.add_argument('--port',type=int,default=47933)
parser.add_argument('--seed',type=int,default=123)
parser.add_argument('--ground',action='store_true')
parser.add_argument('--river-bank',choices=['stone','mud'],help='Opt-in imported riverbank PBR material')
parser.add_argument('--river-bank-focus',action='store_true',help='Locked near-bank diagnostic, seed 123 Rivers fixture only')
parser.add_argument('--ground-study',action='store_true')
parser.add_argument('--ocean-study',action='store_true')
parser.add_argument('--coastal-water',action='store_true')
parser.add_argument('--strategic-lighting',action='store_true')
parser.add_argument('--crop-study',action='store_true')
parser.add_argument('--reference-wheat',action='store_true')
parser.add_argument('--mountain-study',action='store_true')
parser.add_argument('--woodland-study',action='store_true')
parser.add_argument('--grove-study',action='store_true')
parser.add_argument('--cavalry-focus',action='store_true')
parser.add_argument('--profile-fixture',action='store_true')
parser.add_argument('--legacy-road',action='store_true')
parser.add_argument('--road-focus',action='store_true')
parser.add_argument('--building-focus',action='store_true')
parser.add_argument('--legacy-ownership',action='store_true')
parser.add_argument('--material-test',action='store_true')
parser.add_argument('--hud-test',action='store_true')
parser.add_argument('--hud-menu',action='store_true')
parser.add_argument('--comparison-view',action='store_true')
parser.add_argument('--orthographic',action='store_true')
parser.add_argument('--night',action='store_true')
parser.add_argument('--atmosphere',action='store_true')
parser.add_argument('--environment-test',action='store_true')
parser.add_argument('--environment-menu',action='store_true')
parser.add_argument('--suffix',default='')
parser.add_argument('--scenario',default='',help='Override the scenario for a single mode')
parser.add_argument('--modes',default='classic,seafarers,citiesKnights,tradersBarbarians,explorersPirates')
args=parser.parse_args()
if args.river_bank_focus and (not args.ground or args.seed!=123 or args.modes!='tradersBarbarians' or args.scenario!='rivers'):
    parser.error('--river-bank-focus requires --ground --seed 123 --modes tradersBarbarians --scenario rivers')
scenarios={'classic':'standard','seafarers':'newShores','citiesKnights':'standard',
           'tradersBarbarians':'merchantTrains','explorersPirates':'landHo'}
out=root.parent/'results/standard-unreal'
out.mkdir(parents=True,exist_ok=True)
for mode in args.modes.split(','):
    shot=root/'Saved'/('HexRuntimeGround.png' if args.ground else 'HexRuntimeStrategic.png')
    old=shot.stat().st_mtime if shot.exists() else 0
    shot.with_suffix('.camera.json').unlink(missing_ok=True)
    command=[args.unreal,str(root/'HexLandLab.uproject'),'/Engine/Maps/Entry?game=/Script/HexLandLab.HexLandDemoMode',
      '-game','-windowed','-ResX=1280','-ResY=800','-ForceRes','-nosplash','-NoSound','-HexLandRuntime',
      '-HexBridgePort='+str(args.port),'-HexSeed='+str(args.seed),'-HexRuntimeCapture',
      '-HexMode='+mode,'-HexScenario='+(args.scenario or scenarios[mode]),
      '-DisablePlugins=PythonScriptPlugin,EditorScriptingUtilities,ModelContextProtocol,ToolsetRegistry,EditorToolset,BlueprintToolsets,AutomationTestToolset,PCGToolset,PerfToolset']
    if args.ground:command.append('-HexRuntimeGround')
    if args.river_bank:command.append('-HexRiverBank'+args.river_bank.capitalize())
    if args.river_bank_focus:command.append('-HexRiverBankFocus')
    if args.ground_study:command.append('-HexGroundStudy')
    if args.ocean_study:command.append('-HexOceanStudy')
    if args.coastal_water:command.append('-HexCoastalWater')
    if args.strategic_lighting:command.append('-HexStrategicLighting')
    if args.crop_study:command.append('-HexCropStudy')
    if args.reference_wheat:command.append('-HexReferenceWheat')
    if args.mountain_study:command.append('-HexMountainStudy')
    if args.woodland_study:command.append('-HexWoodlandStudy')
    if args.grove_study:command.append('-HexGroveStudy')
    if args.cavalry_focus:command.append('-HexCavalryFocus')
    if args.profile_fixture:command.append('-HexProfileFixture')
    if args.legacy_road:command.append('-HexLegacyRoad')
    if args.road_focus:command.append('-HexRoadFocus')
    if args.building_focus:command.append('-HexBuildingFocus')
    if args.legacy_ownership:command.append('-HexLegacyOwnership')
    if args.material_test:command.append('-HexMaterialTest')
    if args.hud_test or args.hud_menu:command.append('-HexHudTest')
    if args.hud_menu:command.append('-HexHudMenuCapture')
    if args.comparison_view:command.append('-HexComparisonView')
    if args.orthographic:command.append('-HexOrthographic')
    if args.night:command.append('-HexNight')
    if args.atmosphere:command.append('-HexAtmosphere')
    if args.environment_test or args.environment_menu:command.append('-HexEnvironmentTest')
    if args.environment_menu:command.append('-HexEnvironmentMenuCapture')
    with (root/'Saved'/('capture-'+mode+'.log')).open('w') as log:
        process=subprocess.Popen(command,stdout=log,stderr=subprocess.STDOUT)
        try:
            for _ in range(240):
                if shot.exists() and shot.stat().st_mtime>old:
                    time.sleep(2)
                    shutil.copy2(shot,out/(mode+('-ground' if args.ground else '')+args.suffix+'.png'))
                    metadata={
                        'seed':args.seed,'scenario':args.scenario or scenarios[mode],
                        'mode':mode,'renderer':'unreal','viewport':[1280,800],
                        'projection':'orthographic' if args.orthographic else 'perspective',
                        'environment':{'night':args.night,'clouds':args.atmosphere},
                        'graphics':{'settings':'engine defaults','arguments':command[2:]},
                        'camera':{'view':'ground' if args.ground else 'strategic',
                                  'comparison':args.comparison_view,'actualTransform':None},
                    }
                    camera_file=shot.with_suffix('.camera.json')
                    if camera_file.exists():
                        metadata['camera']['actualTransform']=json.loads(camera_file.read_text())
                    if args.profile_fixture:
                        metadata['stateFile']=os.environ.get('HEX_UNREAL_PROFILE_FIXTURE',str(root/'Saved/HexLandSessions/profile-fixture.json'))
                    target=out/(mode+('-ground' if args.ground else '')+args.suffix+'.png')
                    settings=pathlib.Path('/tmp/hex-visual-settings-'+str(process.pid)+'.json')
                    settings.write_text(json.dumps(metadata))
                    try:
                        subprocess.run(['node',str(root.parent/'visual-manifest.mjs'),str(target),str(settings)],check=True)
                    finally:
                        settings.unlink(missing_ok=True)
                    print(mode,'captured',flush=True)
                    break
                if process.poll() is not None:raise RuntimeError('Unreal exited '+str(process.returncode))
                time.sleep(1)
            else:raise TimeoutError('Capture timed out: '+mode)
        finally:
            process.terminate()
            try:process.wait(timeout=15)
            except subprocess.TimeoutExpired:process.kill();process.wait()
