// 自動產生（scratchpad bg3loca/gen_passives.py）：職業與子職業的被動選擇。
// 來源：遊戲 PassiveLists.lsx、Passive.txt 的 DisplayName／Description，名稱與說明取自官方繁體中文語言檔。
import type { ClassOptionDef } from './classOptions';

export const PASSIVE_OPTIONS: Record<string, ClassOptionDef[]> = {
  style: [
    {"id": "fs-archery", "name": "箭術", "nameEn": "Archery", "desc": "你的遠端武器攻擊獲得+2加值。", "level": 1},
    {"id": "fs-defence", "name": "防禦", "nameEn": "Defence", "desc": "穿戴護甲時，防禦等級獲得+1加值。", "level": 1},
    {"id": "fs-duelling", "name": "對決", "nameEn": "Duelling", "desc": "當你單手使用一件非雙手近戰武器、且另一隻手未裝備武器時，該武器可以額外造成2點傷害。", "level": 1},
    {"id": "fs-gwf", "name": "巨武器戰鬥", "nameEn": "Great Weapon Fighting", "desc": "當你在使用雙手近戰武器的傷害擲骰中擲出1或2時，你可以重新擲骰且必須使用新的擲骰結果。", "level": 1},
    {"id": "fs-protection", "name": "保護", "nameEn": "Protection", "desc": "當你持有一面盾牌的時候，若敵人攻擊你1.5 公尺範圍內的任何盟友，則可以為該次攻擊強加劣勢。你必須能夠看見該名敵人。", "level": 1},
    {"id": "fs-twf", "name": "雙武器戰鬥", "nameEn": "Two-Weapon Fighting", "desc": "使用副手武器發動攻擊時，你可以將自己的屬性調整值增加至攻擊傷害。", "level": 1},
  ],
  explorer: [
    {"id": "ne-beast-tamer", "name": "馴獸師", "nameEn": "Beast Tamer", "desc": "你與動物們有著強大的羈絆。可以在不消耗法術位的情況下施展獲得魔寵。", "level": 1},
    {"id": "ne-urban", "name": "城市追蹤者", "nameEn": "Urban Tracker", "desc": "作為探索城市的專家，你獲得了巧手擅長。", "level": 1},
    {"id": "ne-cold", "name": "廢墟漂泊者：寒冷", "nameEn": "Wasteland Wanderer: Cold", "desc": "你在荒涼的凍土度過了無盡的歲月。獲得寒冷傷害抗力。", "level": 1},
    {"id": "ne-fire", "name": "廢墟漂泊者：火焰", "nameEn": "Wasteland Wanderer: Fire", "desc": "你在禁制沙漠度過了無盡的歲月。獲得火焰傷害抗力。", "level": 1},
    {"id": "ne-poison", "name": "廢墟漂泊者：毒素", "nameEn": "Wasteland Wanderer: Poison", "desc": "你在腐臭的泥沼度過了無盡的歲月。獲得毒素傷害抗力。", "level": 1},
  ],
  prey: [
    {"id": "prey-colossus", "name": "巨像屠夫", "nameEn": "Colossus Slayer", "desc": "每回合一次，如果目標低於生命值上限，則你的武器攻擊對其額外造成1d8傷害。", "level": 1},
    {"id": "prey-giant", "name": "巨人殺手", "nameEn": "Giant Killer", "desc": "如果一個大型或更大的生物朝你發起攻擊，你可以使用反應來發動一次近戰攻擊。", "level": 1},
    {"id": "prey-horde", "name": "滅族者", "nameEn": "Horde Breaker", "desc": "瞄準兩個站得很近的生物，對他們發起快速連續的攻擊。", "level": 1},
  ],
  tactics: [
    {"id": "tac-escape", "name": "衝出重圍", "nameEn": "Escape the Horde", "desc": "針對你的藉機攻擊會處於劣勢。", "level": 1},
    {"id": "tac-steel", "name": "鋼鐵意志", "nameEn": "Steel Will", "desc": "你無可動搖的意志讓你在針對恐慌的豁免檢定處於優勢。", "level": 1},
    {"id": "tac-multiattack", "name": "多重攻擊防禦", "nameEn": "Multiattack Defence", "desc": "敵人攻擊你時，其額外攻擊擲骰承受-4 減值，直到其下一回合開始。", "level": 1},
  ],
  swarm: [
    {"id": "swarm-bee", "name": "蜜蜂軍團", "nameEn": "Legion of Bees", "desc": "獲得一群與你並肩作戰的蜜蜂。每回合對一個敵人發起攻擊後，叢集能為你提供三種形式的協助：攻擊並造成額外的穿刺傷害、將敵人推離你身邊、或者將你傳送到一個更安全的地點。", "level": 1},
    {"id": "swarm-jellyfish", "name": "水母雲", "nameEn": "Cloud of Jellyfish", "desc": "獲得一群與你並肩作戰的水母。每回合對一個敵人發起攻擊後，叢集能為你提供三種形式的協助：攻擊並造成額外的閃電傷害、讓你的敵人感電、或者將你傳送到一個更安全的地點。", "level": 1},
    {"id": "swarm-moth", "name": "飛蛾疾風", "nameEn": "Flurry of Moths", "desc": "獲得一群與你並肩作戰的飛蛾。每回合對一個敵人發起攻擊後，叢集能為你提供三種形式的協助：攻擊並造成額外的心靈傷害、讓你的敵人目盲、或者將你傳送到一個更安全的地點。", "level": 1},
  ],
  heart: [
    {"id": "heart-bear", "name": "蠻熊之心", "nameEn": "Bear Heart", "desc": "狂暴時，你可以使用無情殘暴，同時獲得除了心靈以外所有傷害型別的抗力。", "level": 1},
    {"id": "heart-eagle", "name": "飛鷹之心", "nameEn": "Eagle Heart", "desc": "狂暴時，你可以使用俯衝突襲。同時敵人在對你發起的藉機攻擊中將處於劣勢，且你可以用附贈動作施展疾走。", "level": 1},
    {"id": "heart-elk", "name": "麋鹿之心", "nameEn": "Elk Heart", "desc": "狂暴時，你可以使用原始踐踏，且你的移動速度提高4.5 公尺。", "level": 1},
    {"id": "heart-tiger", "name": "猛虎之心", "nameEn": "Tiger Heart", "desc": "狂暴時，你可以使用猛虎嗜血，並且你的跳躍距離提高4.5 公尺。", "level": 1},
    {"id": "heart-wolf", "name": "狂狼之心", "nameEn": "Wolf Heart", "desc": "狂暴時，你可以使用激勵咆哮，並且你的盟友對你身周2 公尺範圍內的敵人進行近戰攻擊擲骰時將具有優勢。", "level": 1},
  ],
  aspect: [
    {"id": "aspect-bear", "name": "熊", "nameEn": "Aspect of the Beast: Bear", "desc": "熊的面貌使你充滿力量。你的負重加倍，還會在力量檢定中處於優勢。", "level": 1},
    {"id": "aspect-chimpanzee", "name": "大猩猩", "nameEn": "Aspect of the Beast: Chimpanzee", "desc": "大猩猩的面貌賦予你靈活的惡作劇能力。你獲得了墜落傷害抗力，還能朝目標投擲營地補給，使其目盲。", "level": 1},
    {"id": "aspect-crocodile", "name": "鱷魚", "nameEn": "Aspect of the Beast: Crocodile", "desc": "鱷魚的面貌能夠增加你在水中的靈敏度。站立在水性地表時，你的移動速度會提高3 公尺。站在光滑表面時，你在針對倒伏的豁免檢定中會處於優勢。", "level": 1},
    {"id": "aspect-eagle", "name": "鷹", "nameEn": "Aspect of the Beast: Eagle", "desc": "鷹的面貌會強化你的視覺。你在黑暗中的視覺範圍為12 公尺，還會在察覺檢定中獲得優勢。", "level": 1},
    {"id": "aspect-elk", "name": "駝鹿", "nameEn": "Aspect of the Beast: Elk", "desc": "駝鹿的面貌賦予了你令人驚異的敏捷度。你可以使用駝鹿面貌賦予自己以及附近盟友額外的移動速度。", "level": 1},
    {"id": "aspect-honeybadger", "name": "蜜獾", "nameEn": "Aspect of the Beast: Honey Badger", "desc": "如果你在回合開始時處於中毒、恐慌或魅惑狀態，那麼就有50%的機率可以在不消耗狂暴次數的情況下直接進入狂暴狀態。", "level": 1},
    {"id": "aspect-stallion", "name": "雄馬", "nameEn": "Aspect of the Beast: Stallion", "desc": "雄馬的面貌能讓你的行動更加安全。疾走會賦予你等同於自身野蠻人等級兩倍的臨時生命值。", "level": 1},
    {"id": "aspect-tiger", "name": "老虎", "nameEn": "Aspect of the Beast: Tiger", "desc": "老虎的面貌為你注入了無情的殘暴之力。你針對流血或中毒目標的攻擊擲骰會獲得額外的力量調整值，同時還會獲得求生擅長。", "level": 1},
    {"id": "aspect-wolf", "name": "狼", "nameEn": "Aspect of the Beast: Wolf", "desc": "狼的面貌增強了你的隱匿性。你獲得了隱匿擅長，且可以使用狼之面貌。", "level": 1},
    {"id": "aspect-wolverine", "name": "狼獾", "nameEn": "Aspect of the Beast: Wolverine", "desc": "狼獾的面貌給予你堅持不懈地追逐獵物的威能。當你對一個流血或中毒的目標發動攻擊時，還可以使其跛足一回合。", "level": 1},
  ],
  man: [
    {"id": "man-commanders-strike", "name": "指揮官奇襲", "nameEn": "Commander's Strike", "desc": "指揮一個盟友攻擊一個敵人。盟友會在其下一回合使用自身反應發動一次武器攻擊。", "level": 1},
    {"id": "man-disarming", "name": "繳械攻擊", "nameEn": "Disarming Attack", "desc": "消耗一枚卓越骰子，發動一次攻擊，造成一個額外的卓越骰子傷害，同時有可能迫使目標扔掉手中的武器。", "level": 1},
    {"id": "man-distracting", "name": "分神攻擊", "nameEn": "Distracting Strike", "desc": "讓你的目標分神，同時讓盟友下一次針對他們的攻擊擲骰處於優勢。", "level": 1},
    {"id": "man-evasive", "name": "靈巧步法", "nameEn": "Evasive Footwork", "desc": "在本回合結束前，敵人對你發動的近戰攻擊將會處於劣勢。", "level": 1},
    {"id": "man-feinting", "name": "詭詐攻擊", "nameEn": "Feinting Attack", "desc": "你可以在一回閤中同時使用動作以及附贈動作攻擊一個目標，攻擊會處於優勢，同時能造成附加的卓越骰子傷害。", "level": 1},
    {"id": "man-goading", "name": "挑釁攻擊", "nameEn": "Goading Attack", "desc": "造成一個額外的卓越骰子傷害，同時嘗試挑釁目標朝你發動攻擊。目標在攻擊其他生物時會處於劣勢。", "level": 1},
    {"id": "man-manoeuvring", "name": "策動攻擊", "nameEn": "Manoeuvring Attack", "desc": "消耗一個卓越骰子，發動一次攻擊，造成一個額外的卓越骰子傷害。命中後，選擇一個友好生物，恢復其一半的移動速度。此外，該生物不會招致藉機攻擊。", "level": 1},
    {"id": "man-menacing", "name": "恐嚇攻擊", "nameEn": "Menacing Attack", "desc": "消耗一枚卓越骰子，發動一次攻擊，造成一個額外的卓越骰子傷害，同時有可能讓目標陷入恐慌狀態。", "level": 1},
    {"id": "man-precision", "name": "精準攻擊", "nameEn": "Precision Attack", "desc": "消耗一個卓越骰子，將其加入攻擊擲骰中。", "level": 1},
    {"id": "man-pushing", "name": "推撞攻擊", "nameEn": "Pushing Attack", "desc": "消耗一個卓越骰子，發動一次攻擊，造成一個額外的卓越骰子傷害。同時有可能將目標推後4.5 公尺。", "level": 1},
    {"id": "man-rally", "name": "鼓舞", "nameEn": "Rally", "desc": "消耗一個卓越骰子，賦予一位盟友GainTemporaryHitPoints(8)，增強其決心。", "level": 1},
    {"id": "man-riposte", "name": "反擊", "nameEn": "Riposte", "desc": "當一個敵對生物的近戰攻擊沒有命中你時，消耗一個卓越骰子對其發動一次強力反擊，造成一個額外的卓越骰子傷害。", "level": 1},
    {"id": "man-sweeping", "name": "橫掃攻擊", "nameEn": "Sweeping Attack", "desc": "使用你的武器快速橫掃，一次性攻擊多個敵人。傷害擲骰會使用你的卓越骰子。", "level": 1},
    {"id": "man-trip", "name": "摔絆攻擊", "nameEn": "Trip Attack", "desc": "消耗一枚卓越骰子，發動一次攻擊，造成一個額外的卓越骰子傷害，同時有可能讓目標陷入倒伏狀態。", "level": 1},
  ],
};
