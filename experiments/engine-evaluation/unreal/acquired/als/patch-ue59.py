"""Adapt the pinned ALS source to UE 5.9's Control Rig parent accessor."""
import sys
from pathlib import Path

file=Path(sys.argv[1])/'Source/ALS/Private/Nodes/AlsRigUnit_ChainLength.cpp'
source=file.read_text()
replacements={
    'ParentElement = SingleParentElement->ParentElement;':
        'ParentElement = const_cast<FRigTransformElement*>(SingleParentElement->GetParent());',
    'for (const auto& ParentConstraint : MultiParentElement->ParentConstraints)\n\t\t\t\t{':
        'const auto ParentConstraints{Hierarchy->GetRigElementParentConstraints(MultiParentElement)};\n\t\t\t\tfor (int32 ConstraintIndex{}; ConstraintIndex < ParentConstraints.Num(); ++ConstraintIndex)\n\t\t\t\t{\n\t\t\t\t\tconst auto ParentConstraint{ParentConstraints[ConstraintIndex]};',
    'ParentElement = ParentConstraint.ParentElement;':
        'ParentElement = const_cast<FRigTransformElement*>(ParentConstraint.GetParent());',
}
for old,new in replacements.items():
    if source.count(old)!=1:
        raise SystemExit(f'Unexpected ALS source for UE 5.9 patch: {old}')
    source=source.replace(old,new)
file.write_text(source)
