# NAMES — グローバル名の登録簿

全jsファイルが1つのグローバル空間を共有する。同名宣言は後から読んだファイルが勝ち、エラーにもならないため、衝突は無言で既存機能を壊す。

- 新しいトップレベル名を足す前に、この一覧と `grep` で重複を確認する。
- この一覧は手で編集しない。版を出す前に `python3 tools/map.py` の出力で下の一覧を差し替える。重複があると終了コード1になるので、先に解消する。
- 1〜2文字の短い名前は中核の状態変数でほぼ埋まっている。新規は3文字以上で、意味の分かる名前を付ける。
- 注意：`OWN` は02のログ用関数（所持カードは `HAVE`）。`say` は13のチュートリアル説明専用（ステージのセリフは `stSay`）。13はチュートリアル中だけ `window.cpu`・`window.vsScreen`・`window.gup` を差し替える。

## 現在の一覧

v0.62 の全22ファイル（00〜20）から `tools/map.py` で生成。トップレベル宣言710件、ファイル間の重複なし。

### 00-custom.js
FRD BKD FR_EX BK_EX FRI_K BKO_K FRI BKO friSave bkoSave friTotal frClock frHTML bkCls bkHTML frOf deckBk TTO_K ICO_K TTO ICO ttoSave icoSave RAR_N RAR rarOf priceOf

### 01-cards.js
adj fl SEL B D TODO TX mk adj8 isTr gm guardSet fadeOut mq edge noUp gb RN byCard addHand addDeck SPAWN_HINT deckTake toDeck grassToHand mvCard emAdj spawnAt prolif bonusAt trCells deckFx dkL prolifRsv prolifGo isFr gFire FIN addPt hcSync isVg lnR sameX cnC cnO noDn pwTa ppkR ppkSd ppkSg ppkM ppkS ppkN ppkWho ppkK ppkAll ppkPick ppkFx ppkRm ppkLn PPK_S PPK_E ppkPickW ppkRoll yd ydList ydRand ydOut ydHand ydPlace freeC yardTurnEnd takeHand CARDS mkDeck pwSt pw AN

### 01-paint.js
keyOf paint

### 02-battle.js
$ rnd sleep dr ar S tutEv OWN cellN LG lgArea forceEnd init next rcOne rcs rcGive left sums wins planned stockPut stockBack planClear leaveHand planCancel PIN actT skh bedH sk0h sk1h mainGive mulligan sweep yardAdd yardHand rm isAct pick useAct drainQ turnCount fxAllow pwSnap pwPop toss discard fire onPlace commit commitRun endBattle finEnd jig unpin FXL RM puff fxc windAt clashAt spdAt areaAt flyPt lostPt finale castAt vanish2 vburst ovanish spill inR DIS vanish SKIN battle banner info INFO finfo IC PF placeInfo showCard setMana setOMana hoverInfo HPOS HNUM render gauge arrow ease drawArrow DR JD openBd

### 03-art-detail.js
ART ARTL ARTV stkV BGI drawBG MODE PX tiltRaf stk mdBtns mnTx ibHTML escRe linkText grBtn blobPathD OG_F ogRib ogGold og bgRib dwv ORGN ORG_P orgSvg RD_DV RD_LEAF detailHTML fitPF setMode introOn tiltKick PVI drawPivot tiltLayers tiltTick

### 04-home-deck.js
DK_KEY isMn POOL TOKS MAINS NORM byN DEF_MAIN DEF_K OWN_K OWN_DEF HAVE owned ownSave ownAdd dkNew BM DKS ACT SELD started DKL LP TOAST dkSave dkFull dkCnt myDeck homeOpen hmCard homeRender hmDetail HITS dkMatch cardEl emptyEl dkRender dkCards dkToggle dkShake dkDetail dkb lpEnd DRG FLING CAUGHT dkg flingStop fling drgEnd BKP bkpRender bkpOpen

### 05-profile.js
NMK PID HOLT_TT PROF_K EPI ICON_E ART_N CHR CHR_DEF chOk chPl chImg chName chLoad CHO_K CHO_DEF CHO PROF profSave avStyle avTxt profShow setName COIN_K coinShow coinSave coinToast coinAdd PNAME SRV wsUrl esc deckLabel ON bsFl pop bsFlip bsetOpen bsetClose PS icOwned ttOwned chOwned PSP chLayers psOpen psSync psClk psClose psList psName soloStart BMT BMI bmFull bmatOpen bmatRender bmatBack bmatGo bmatEdit onl obox onlShow onlClose noSrv wsOpen wsSend errView menuView onlRoomMenu onlRandom onRoomMsg connectRoom slot onlRandomDirect lobbyView startView OA

### 06-online.js
NET mul prnd absO relO OPN PH hashStr netOut netFlush netSend netPush netWait netPlans netReady netLoot netSum netCheck NETQ netRecv netState netStartGame initOnline netForfeitWin netLeave netReconnect NE endShow netEndUpdate netBack netToLobby nbTxt netBanner NB NT

### 07-growth-data.js
GK GNEED FX_CAT FX_MAX FXG FX_UNI FXCFG FX_OLD fxMap fxEid FX_COLORFUL PURPLE FX_PCOL fxEnt fxUni FX_BAN fxOk FX_UQ fxGen FX_W fxPick fxEquip fxNorm GR gsave gst INV_K invSave invTotal toast SHOP_K dayKey hash32 rng32 RAR_W SHOP_N SHT_N SHT_E SH_ORD SH_USE SH_CAP SH_PALE SH_AR SH_TPL shopTiers shopTplIx shopItem shopSplit shopExists shopPool shopDraw SHOP shopSave shopSync shopLineup SH shopOwned shopHave shopSt shopInfo shopPv shopSample shopCard shopPlate shopVisHTML shopStars shopDeck shopCap shopPrice shopItemHTML SHS_L SHS SHSTM shopIdle HOLT_IMG shopSay shopMast shopRender shopTimer shopOpen SD shopDetail shopSlider shopBuy shopDetailClose SHC shcPv shopGet fxR fxLite fxHTML fxName eqOf

### 08-fx-engine.js
FXSPR LIO FXE fxSet frSet frScan fxScan

### 09-growth-ui.js
FXSEL GCUR CTAB CNEW CPOP CTOP GSEL RGPEND GRES CUST growCard lvUp guBurst cardGet gup gClose custCats leftHTML frTh genHTML frListHTML listHTML eqHTML custRender custList lookOf gPreview PVC pvwMount custOpen

### 10-cpu.js
CPULV cpuClamp cpuLvName cpuP cpu AI_V AI_PT AI_S aiOwn aiTop CPU_FX aiGather aiEff aiT1 aiTrig AI_BAD AI_USE aiUse aiPlace aiDep aiPotCells aiPot aiSynD AI_SYN aiAct aiSample aiGauss aiScore aiPlan cpuPick

### 11-solo.js
STAGE_KEY STAGE_COIN STAGE_FR_N TIER_LOCK TIERS STAGES stageLvOf stageEnc stageNames stageDeck stageProg tierDone tierOpen stageCnt tierDefault stageInit stageStart stageCol stageLv stageRw stageDetail stageOpen stageClose tierPick stageFight soloTab bmTabs stageUi stageEnd SPK pickDraw pickAdd pickDrop pickShow pickFit pickReveal pickTake

### 12-battle-ui.js
CPU_WHO okIc whoMe nameCh whoCpu whoOpp chEx chHTML plHTML plShow plEnd cpuDk oppBk bui ruleShow vsScreen LGW LGI LGN lgNames lgLink LGD lgdHide lgHTML lgRender lgLive lgOpen lgClose FFW ffShut surrender YDSEL ydChoose YDW ydRender ydLive

### 13-tutorial.js
TUTC TUT_K TUT_BAK TUT_ABORT TUT tutNew tw tutKeep tsleep until q1 rectOf hit tutBuild chFace setText finType hideBox advance place allowOf setStep sents say click drag GATE gate nudge loop tutStart tutAbort closeAll tutEnd sHome sCards sGrow tutLevelPop sBack sBattle sBye tutBattleStart tutRig tutCpu cellQ freeMode BH tutT1 tutT2 tutT3

### 14-lines.js
LINES LINES_T TIER_TONE LINE_CFG LINE_END SAYLAST sayShow sayPlace sayCh sayEnd stSay

### 15-entrance.js
ENTR entHas ENT entrance

### 16-entrance-flora.js


### 17-entrance-cedar.js


### 18-scene.js
SCN SCN_STD SCN_RND scnStage scnHas scnDrawn scnDraw SCN_Q scnLook scnSun scnDots scnApply

### 19-transition.js
SCR_MS SCR_EASE SCR_CALM scrIn scrSeq scrPt scrEdge scrXY scrArea scrBand scrRun scrGo

### 20-summon.js
SUM smCalm smIO smH smAt smKey smFace smBits smTilt smStage summonWarm stkRect summon CLS clash smShatter
