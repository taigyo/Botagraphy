# NAMES — ボタグラフィ グローバル名の登録簿

全ファイルが1つのグローバル空間を共有する（普通の `<script>` を番号順に読むだけ）。**後から読んだファイルの同名宣言が勝ち、エラーにもならない**ので、名前の衝突は無言で既存機能を壊す。

## ルール
- 新しいトップレベル名（関数・const・let・var）を足す前に、このファイルと `grep` で重複を確認する。
- 版を出したら、この一覧を再生成して差し替える（下の「再生成」参照）。手で書き足さない。
- 過去の衝突：`OWN`（02のログ用関数と所持管理で衝突 → 所持は `HAVE` に）、`say`（14のセリフ用が13のチュートリアル説明用を上書き → セリフ側を `stSay` に改名）。

## 衝突チェック結果
- 対象：v0.35 の全18ファイル（00〜17。15〜17 は手で追記）。
- **ファイル間での重複宣言：なし**（2026-12-07 確認）。

## 使ってはいけない・注意の名前
- `OWN` … 02-battle.js のログ用関数として使用済み。所持カードは `HAVE`（04）。
- `say` … 13-tutorial.js のチュートリアル説明専用。ステージのセリフは `stSay`（14）。
- 1〜2文字の短い名前（`S` `BM` `GR` など）は中核の状態変数でほぼ埋まっている。新規は3文字以上で、意味の分かる名前を付ける。
- 意図的な上書き（宣言ではないので衝突チェックには出ない）：13-tutorial.js がチュートリアル中だけ `window.cpu`・`window.vsScreen`・`window.gup` を差し替える。09-growth-ui.js の `BG` も `window.BG` への代入で作る。

## ファイル間の主なAPI（他ファイルから呼ばれる入口）
| 名前 | 定義 | 呼ばれる場面 |
|---|---|---|
| `init` / `initOnline` | 02 / 06 | バトル開始（ソロ／オンライン） |
| `soloStart` / `bmatOpen` / `bmatGo` / `bmatRender` | 05 | バトル設定・ステージ開始の流れ |
| `stageEnc` / `stageDeck` / `stageEnd` | 11 | `BM.st` の符号化、ステージ用デッキ、`commit`・`forceEnd`（02）からの勝敗通知 |
| `stageOpen` / `stageDetail` / `stageFight` / `tierPick` | 11 | ステージ詳細パネルと「挑む」 |
| `cpu` / `aiPlan` / `cpuPick` | 10 | 02 がCPUの手と選択を聞く |
| `tutEv` | 02 | バトル中の出来事をチュートリアル（13）へ通知 |
| `stSay` | 14 | 02・11 がステージ相手のセリフを出す |
| `vsScreen` | 12 | 02・06 がマリガン直前に表示（`typeof` で呼ぶ） |
| `bui` / `plEnd` / `chHTML` / `chEx` | 12 | プレイヤー表示の構築・結果の表情差し替え |
| `surrender` | 12 | 降参 → `forceEnd`（02） |
| `detailHTML` / `ibHTML` / `orgSvg` | 03 | 詳細表示・カード面・背景シート |
| `frHTML` / `bkHTML` / `rarOf` | 00 | 枠・裏面の描画とレア度 |
| `fxLite` / `shopLineup` / `shopOpen` | 07 | 簡易エフェクト、ショップ抽選と表示 |
| `FXE` / `fxScan` / `frScan` | 08 | Canvasエフェクトと、絵へのエフェクト・枠の走査 |
| `BG` | 09 | ボタコインの所持・増減 |
| `HAVE` / `owned` / `ownAdd` | 04 | 所持カードの判定と追加 |
| `CHO` / `chHas` / `choAdd` | 05 | 所持キャラの判定と追加 |
| `ENTR` / `ENT` / `entHas` / `entrance` | 15 | `commitRun`（02）がメインカードの配置の直前に呼ぶ（`typeof entHas` で確認してから） |
| `addHand` / `addDeck` / `prolif` / `gb` / `bonusAt` / `RN` | 01 | 効果エンジンの部品（手札・デッキ操作、増殖、パワー加算、共有乱数） |
| `onlRandomDirect` / `lobbyView` / `connectRoom` | 05・06 | オンラインの入口とロビー |

## 再生成
パーサでトップレベル宣言を抜く（この版は acorn で生成）。`tools/map.py` でも同等の一覧が出る。生成したら、このファイルの「衝突チェック結果」の日付と対象版を更新し、重複が出たら先に解消する。

---
### 00-custom.js
FRD BKD FR_EX FRI_K FRI BKO friSave friTotal frClock frHTML bkCls bkHTML frOf deckBk TTO_K TTO ICO ttoSave RAR_N RAR rarOf priceOf rarHTML

### 01-cards.js
LBL TM mk CARDS mkDeck pw EF adj fl SEL B D TODO TX adj8 isTr gm guardSet fadeOut mq edge noUp gb RN byCard addHand addDeck SPAWN_HINT grassToHand emAdj spawnAt prolif bonusAt trCells deckFx dkL prolifRsv prolifGo isFr gFire FIN addPt hcSync pwSt AN

### 02-battle.js
$ rnd sleep dr ar S tutEv OWN LG lgArea forceEnd init next rcOne rcs rcGive left sums wins planned leaveHand planCancel PIN actT skh mulligan sweep rm isAct pick useAct drainQ fire onPlace commit commitRun endBattle finEnd jig unpin FXL RM fxc windAt clashAt spdAt areaAt flyPt lostPt finale castAt vanish2 vburst ovanish spill inR DIS vanish SKIN battle banner info PF placeInfo showCard setMana setOMana HPOS render gauge arrow DR openBd

### 03-art-detail.js
ART ARTV stkV BGI drawBG MODE stk mdBtns ibHTML escRe linkText grBtn blobPathD OG_F ogRib ogGold og bgRib dwv ORGN ORG_P orgSvg RD_DV RD_LEAF detailHTML fitPF setMode introOn tiltKick tiltTick

### 04-home-deck.js
DK_KEY POOL DEF_MAIN OWN_K HAVE owned ownSave ownAdd dkNew BM DKS dkSave dkFull myDeck homeOpen hmCard homeRender hmDetail HITS dkMatch cardEl emptyEl dkRender dkCards dkToggle dkDetail dkb BKP bkpRender bkpOpen

### 05-profile.js
NMK HOLT_TT PROF_K CHR CHO_K PROF profSave avStyle profShow setName COIN_K coinShow coinSave coinToast coinAdd PNAME SRV wsUrl esc deckLabel ON bsFl pop bsFlip bsetOpen bsetClose PS icOwned PSP chLayers psOpen psSync psClk psClose psList psName soloStart BMT BMI bmFull bmatOpen bmatRender bmatBack bmatGo bmatEdit onl onlShow onlClose noSrv wsOpen wsSend errView menuView onlRoomMenu onlRandom onRoomMsg connectRoom slot onlRandomDirect lobbyView startView OA

### 06-online.js
NET mul prnd absO OPN PH hashStr netOut netFlush netSend netPush netWait netPlans netSum netCheck netRecv netState netStartGame initOnline netForfeitWin netLeave netReconnect NE endShow netEndUpdate netBack netToLobby nbTxt netBanner NB

### 07-growth-data.js
GK FX_CAT FX_MAX FXG FX_UNI FXCFG FX_OLD fxEid FX_COLORFUL FX_PCOL fxEnt fxUni FX_BAN FX_UQ fxGen FX_W fxPick fxEquip fxNorm GR gsave gst INV_K invSave toast SHOP_K dayKey hash32 rng32 SHOP_ORDER shopLineup SHOP shopSave shopSync SH SHT_N shopOwned shopInfo shopPv shopCard SHS_L SHS shopIdle shopSay shopRender shopTimer shopOpen SHC shcPv shopConfirm shopGet fxR fxLite fxHTML fxName eqOf

### 08-fx-engine.js
FXSPR LIO FXE ST io rnd PAL DP pal LF SPR COUNTED SPI spImg spDraw raf fcss mkStage reg SMP sampleFor emitPt spawn sizeOf light wrapXY step draw tick fxSet frSet frScan fxScan

### 09-growth-ui.js
FXSEL GCUR CTAB GRES growCard gup gClose custCats leftHTML frTh genHTML frListHTML listHTML eqHTML custRender custList lookOf gPreview PVW pvwOpen pvwClose custOpen

### 10-cpu.js
CPULV cpuClamp cpuLvName cpuP cpu AI_V AI_S aiOwn aiTop CPU_FX aiGather aiEff aiT1 aiTrig AI_BAD AI_USE aiUse aiPlace aiDep aiPotCells aiPot aiSynD AI_SYN aiAct aiSample aiGauss aiScore aiPlan cpuPick

### 11-solo.js
STAGE_KEY TIERS STAGES stageLvOf stageEnc stageNames stageDeck stageProg tierDone tierOpen stageCnt tierDefault stageInit stageStart stageCol stageLv stageDeckHas stageDeckGet stageRw stageDetail stageOpen stageClose tierPick stageFight soloTab bmTabs stageUi stageEnd

### 12-battle-ui.js
CPU_WHO okIc whoMe nameCh whoCpu whoOpp chEx chHTML plHTML plShow plEnd cpuDk oppBk bui ruleShow vsScreen LGW LGI LGN lgNames lgLink LGD lgdHide lgHTML lgRender lgLive lgOpen lgClose FFW ffShut surrender

### 13-tutorial.js
TUTC TUT_K TUT tutNew tw tutKeep tsleep until q1 rectOf hit tutBuild chFace setText finType hideBox advance place allowOf setStep sents say click drag GATE gate nudge loop tutStart tutAbort closeAll tutEnd sHome sCards sGrow tutLevelPop sBack sBattle sBye tutBattleStart tutRig tutCpu cellQ BH tutT1 tutT2 tutT3

### 14-lines.js
LINES LINES_T TIER_TONE LINE_CFG LINE_END sayShow sayPlace sayCh sayEnd stSay

### 15-entrance.js
ENTR ENT entHas entrance
（`T` `cl` `sg` `eo3` `rr` などの部品は `ENT` やクロージャの中にあるのでグローバルではない）

### 16-entrance-flora.js / 17-entrance-cedar.js
（グローバルなし。`ENT.kinds` に登録するだけ）
