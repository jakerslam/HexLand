#include "HexTournamentRPG.h"
#include "AbilitySystemComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "Components/CapsuleComponent.h"
#include "Engine/Engine.h"
#include "Engine/SkeletalMesh.h"
#include "Animation/AnimSequence.h"
#include "UObject/ConstructorHelpers.h"

static void TournamentMessage(const FString& Message)
{
    if(GEngine) GEngine->AddOnScreenDebugMessage(743821,3.f,FColor(255,218,140),Message);
}
void UHexTournamentRPG::AddItem(FName Item)
{
    Inventory.Add(Item);
    TournamentMessage(FString::Printf(TEXT("Received %s"),*Item.ToString()));
}
void UHexTournamentRPG::EquipNext()
{
    if(Inventory.IsEmpty()) {TournamentMessage(TEXT("Inventory empty"));return;}
    int32 Index=Inventory.IndexOfByKey(Equipped);
    Equipped=Inventory[(Index+1)%Inventory.Num()];
    TournamentMessage(FString::Printf(TEXT("Equipped %s"),*Equipped.ToString()));
}
void UHexTournamentRPG::ActivateRecovery()
{
    if(AActor* Owner=GetOwner())
        if(UAbilitySystemComponent* Abilities=Owner->FindComponentByClass<UAbilitySystemComponent>())
            Abilities->TryActivateAbilityByClass(UHexTournamentRecoveryAbility::StaticClass());
}
void UHexTournamentRecoveryAbility::ActivateAbility(const FGameplayAbilitySpecHandle Handle,
    const FGameplayAbilityActorInfo* ActorInfo, const FGameplayAbilityActivationInfo ActivationInfo,
    const FGameplayEventData* TriggerEventData)
{
    AActor* Owner=ActorInfo ? ActorInfo->AvatarActor.Get() : nullptr;
    UHexTournamentRPG* RPG=Owner ? Owner->FindComponentByClass<UHexTournamentRPG>() : nullptr;
    if(!RPG || !RPG->Inventory.Contains(FName(TEXT("Healing tonic"))))
    {
        TournamentMessage(TEXT("A healing tonic is required"));
        EndAbility(Handle,ActorInfo,ActivationInfo,true,true);
        return;
    }
    if(!CommitAbility(Handle,ActorInfo,ActivationInfo))
    {
        EndAbility(Handle,ActorInfo,ActivationInfo,true,true);
        return;
    }
    UHexTournamentRPG* Self=RPG;
    {
        int32 Index=Self->Inventory.IndexOfByKey(FName(TEXT("Healing tonic")));
        Self->Inventory.RemoveAt(Index);
        if(Self->Equipped==FName(TEXT("Healing tonic"))) Self->Equipped=NAME_None;
        Self->Health=FMath::Min(Self->MaxHealth,Self->Health+25);
        TournamentMessage(FString::Printf(TEXT("Recovery: %.0f / %.0f health"),Self->Health,Self->MaxHealth));
    }
    EndAbility(Handle,ActorInfo,ActivationInfo,true,false);
}

void UHexTournamentRPG::Interact()
{
    AActor* Owner=GetOwner();
    if(!Owner) return;
    FVector Start=Owner->GetActorLocation()+FVector(0,0,40);
    FVector End=Start+Owner->GetActorForwardVector()*240;
    FHitResult Hit;
    FCollisionQueryParams Params;
    Params.AddIgnoredActor(Owner);
    if(Owner->GetWorld()->LineTraceSingleByChannel(Hit,Start,End,ECC_Visibility,Params))
        if(AHexTournamentVillager* Npc=Cast<AHexTournamentVillager>(Hit.GetActor()))
        {Npc->Interact(this);return;}
    TournamentMessage(TEXT("No one within reach"));
}
AHexTournamentVillager::AHexTournamentVillager()
{
    Collision=CreateDefaultSubobject<UCapsuleComponent>(TEXT("Collision"));
    RootComponent=Collision;
    Collision->InitCapsuleSize(34,88);
    Collision->SetCollisionProfileName(TEXT("Pawn"));
    Body=CreateDefaultSubobject<USkeletalMeshComponent>(TEXT("Villager"));
    Body->SetupAttachment(Collision);
    Body->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Body->SetRelativeLocation(FVector(0,0,-88));
    Body->SetRelativeRotation(FRotator(0,-90,0));
    static ConstructorHelpers::FObjectFinder<USkeletalMesh> Mesh(TEXT("/Game/HexLand/AnimatedV2/robbers/scout/scout.scout"));
    if(Mesh.Succeeded()) Body->SetSkeletalMesh(Mesh.Object);
    static ConstructorHelpers::FObjectFinder<UAnimSequence> Idle(TEXT("/Game/HexLand/AnimatedV2/robbers/scout/scoutHexRigidRig_HEX_Idle.scoutHexRigidRig_HEX_Idle"));
    if(Idle.Succeeded()) Body->PlayAnimation(Idle.Object,true);
    Greeting=FText::FromString(TEXT("Safe travels, stranger. Take this tonic."));
}
void AHexTournamentVillager::Interact(UHexTournamentRPG* Visitor)
{
    if(!Visitor) return;
    TournamentMessage(Greeting.ToString());
    if(!bGiftGiven){Visitor->AddItem(TEXT("Healing tonic"));bGiftGiven=true;}
}
