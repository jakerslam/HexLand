"""Adapt the pinned ALS source to UE 5.9's Control Rig parent accessor."""
import sys
from pathlib import Path

file=Path(sys.argv[1])/'Source/ALS/Private/Nodes/AlsRigUnit_ChainLength.cpp'
source=file.read_text()
old='ParentElement = ParentConstraint.ParentElement;'
new='ParentElement = const_cast<FRigTransformElement*>(ParentConstraint.GetParent());'
if source.count(old)!=1:
    raise SystemExit('Unexpected ALS source; refusing to patch')
file.write_text(source.replace(old,new))
