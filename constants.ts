import { SensitiveWordCategory } from './types';

export const SENSITIVE_DICTIONARY: SensitiveWordCategory[] = [
  // CRITICAL CATEGORIES (High Risk of Ban)
  {
    id: 'political',
    name: '政治/反動 (高危)',
    description: '涉及敏感時政、反動言論，極易導致直接封號',
    severity: 'critical',
    words: [
      '反共', '台獨', '港獨', '六四', '法輪功', '暴動', 
      '示威', '遊行', '鎮壓', '獨裁', '維權', '習近平', '政府'
    ]
  },
  {
    id: 'adult',
    name: '色情低俗 (高危)',
    description: '涉及色情、猥褻等嚴重違規內容',
    severity: 'critical',
    words: [
      '色情', 'AV', '裸聊', '約炮', '淫穢', '做愛',
      '全裸', '私處', '援交', '一夜情', '三級片'
    ]
  },
  {
    id: 'illegal',
    name: '違法違禁 (高危)',
    description: '涉及賭博、毒品、槍支等違法內容',
    severity: 'critical',
    words: [
      '賭博', '博彩', '毒品', '槍支', '管制刀具', 
      '代孕', '高利貸', '假證', '私彩'
    ]
  },
  {
    id: 'medical_critical',
    name: '醫療違規 (高危)',
    description: '涉及絕對化治療效果承諾',
    severity: 'critical',
    words: [
      '治癒', '根治', '藥到病除', '癌症治療', '腫瘤清除',
      '處方藥', '100%有效', '徹底解決困擾'
    ]
  },

  // WARNING CATEGORIES (Lowers Score / Traffic Limitation)
  {
    id: 'traffic',
    name: '引流行爲 (限流)',
    description: '誘導私下交易或跳轉外部平台',
    severity: 'warning',
    words: [
      '私我', '滴滴', 'DD', '加V', '加微信', 'QQ號', 
      '聯繫方式', '主頁有', '二維碼', '外鏈', '領取資源'
    ]
  },
  {
    id: 'financial',
    name: '金融營銷 (限流)',
    description: '涉及投資回報許諾',
    severity: 'warning',
    words: [
      '穩賺', '保本', '高收益', '代投', '跟單', '帶單', 
      '虛擬貨幣', '比特幣', '必漲', '內幕消息'
    ]
  },
  {
    id: 'absolute',
    name: '絕對化用語',
    description: '違反廣告法，使用極端形容詞',
    severity: 'warning',
    words: [
      '最好', '最佳', '第一', '首選', '頂級', '超級', 
      '高級', '世界級', '全網最低', '史上最強', '國家級',
      '絕對', '肯定', '100%', '唯一', '無人能及'
    ]
  },
  {
    id: 'medical_warning',
    name: '醫療擦邊 (需謹慎)',
    description: '功效性描述需客觀',
    severity: 'warning',
    words: [
      '祛痘', '美白', '抗衰', '減肥', '瘦身', 
      '豐胸', '增高', '速效', '幾天見效'
    ]
  },
  {
    id: 'controversial',
    name: '誇張營銷',
    description: '過度承諾或製造焦慮',
    severity: 'warning',
    words: [
      '必買', '必去', '性價比之王', '強烈推薦', 
      '驚人效果', '再不搶就沒了', '後悔沒早買'
    ]
  }
];

export const XHS_RED = '#ff2442';
