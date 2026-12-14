# Modèle de rapport

> **Rédige le rapport en anglais.** Les juges sont internationaux.
> Règle de ton : pas d'adjectif, pas de « critique », pas de survente.
> Des faits, des numéros de ligne, un PoC qui tourne.

---

## Title

Une phrase factuelle qui décrit le mécanisme, pas la conséquence.

| ❌ | ✅ |
|---|---|
| Critical bug: funds can be stolen | `withdrawTo` lets a delegate move funds to an arbitrary address when the internal allowlist is disabled |
| Missing access control | `initializeSigner` accepts a signer for any account, including one that has already rotated |

## Severity

`Critical` / `High` / `Medium` / `Low` / `Insight` — selon la grille du programme.
Si tu hésites entre deux niveaux, prends **le plus bas** et explique pourquoi.

## Asset

Le contrat ou le fichier précis, tel qu'il apparaît dans la liste d'assets du scope.

## Description

```
<Une ou deux phrases : ce que le code fait, ce qu'il devrait faire.>

    <extrait de code, 5 à 15 lignes, avec le chemin du fichier et le numéro de ligne>

<Explication ligne par ligne de pourquoi c'est faux.>
```

## Impact

Ce qui se passe concrètement, avec des chiffres si possible.

- Qui perd quoi.
- Dans quelles conditions.
- **Ce qui n'est PAS démontré** — le dire explicitement est un signal de crédibilité.

## Proof of Concept

```
<Commandes de reproduction.>
<Le test Foundry/Hardhat qui échoue sans le correctif et passe avec.>
```

Pour un Insight, le PoC n'est pas exigé mais une description précise des conditions l'est.

## Recommendation

```
<Le correctif, en code.>
```

---

## Checklist avant envoi

- [ ] Le titre décrit un mécanisme, pas une émotion
- [ ] Chaque affirmation renvoie à `fichier:ligne`
- [ ] Le PoC tourne sur un clone frais
- [ ] J'ai vérifié que ce n'est pas un known issue du programme
- [ ] J'ai vérifié que ce n'est pas hors scope
- [ ] J'ai testé que le correctif proposé corrige vraiment
- [ ] La sévérité est celle que je peux défendre devant un juge

## Les 5 erreurs qui font rejeter un rapport

| Erreur | Conséquence |
|---|---|
| Pas de PoC | rejet automatique en C/H/M |
| Le scénario suppose un admin malveillant | hors scope dans 95 % des programmes |
| Le gain est inférieur au coût | « négligeable », rétrogradé |
| Le bug est dans une dépendance non listée | hors scope |
| Le rapport décrit un comportement voulu | invalide |
