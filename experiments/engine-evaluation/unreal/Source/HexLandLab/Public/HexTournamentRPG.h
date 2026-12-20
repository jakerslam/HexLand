#pragma once
#include "CoreMinimal.h"
#include "Components/ActorComponent.h"
#include "GameFramework/Actor.h"
#include "Abilities/GameplayAbility.h"
#include "HexTournamentRPG.generated.h"

// Experimental presentation-only state, independent of HexLand simulation.
UCLASS()
class HEXLANDLAB_API UHexTournamentRecoveryAbility : public UGameplayAbility
{
    GENERATED_BODY()
public:
    virtual void ActivateAbility(const FGameplayAbilitySpecHandle Handle,
        const FGameplayAbilityActorInfo* ActorInfo, const FGameplayAbilityActivationInfo ActivationInfo,
        const FGameplayEventData* TriggerEventData) override;
};

UCLASS(ClassGroup=(Tournament))
class HEXLANDLAB_API UHexTournamentRPG : public UActorComponent
{
    GENERATED_BODY()
public:
    UPROPERTY(VisibleAnywhere) float Health=65;
    UPROPERTY(VisibleAnywhere) float MaxHealth=100;
    UPROPERTY(VisibleAnywhere) float Strength=10;
    UPROPERTY(VisibleAnywhere) TArray<FName> Inventory;
    UPROPERTY(VisibleAnywhere) FName Equipped;
    void AddItem(FName Item);
    void EquipNext();
    void ActivateRecovery();
    void Interact();
};

UCLASS()
class HEXLANDLAB_API AHexTournamentVillager : public AActor
{
    GENERATED_BODY()
public:
    AHexTournamentVillager();
    UPROPERTY(EditAnywhere) FText Greeting;
    void Interact(UHexTournamentRPG* Visitor);
private:
    UPROPERTY() TObjectPtr<class USkeletalMeshComponent> Body;
    UPROPERTY() TObjectPtr<class UCapsuleComponent> Collision;
    bool bGiftGiven=false;
};
