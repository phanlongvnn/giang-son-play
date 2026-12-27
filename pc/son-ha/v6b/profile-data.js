// BQGame60.newGame seeds 307–339, first recruit per type. Source b1a9cde. Chỉ còn số mẫu; vai, chiêu, hướng build đọc từ game60-data (18/12).
const dossierSamples={
 "khienmay": {
  "age": 25,
  "baseDelta": {
   "hp": 0,
   "attack": 4,
   "armor": 8,
   "attackRate": -18,
   "moveSpeed": -3,
   "rageRate": 18
  },
  "attackRate": 0.6,
  "growthRanks": {
   "hp": "C",
   "attack": "C",
   "armor": "C",
   "speed": "B"
  },
  "mental": 3,
  "physique": 3,
  "innateTalent": {
   "id": "thanh_luy1",
   "name": "Thành Lũy I",
   "family": "thanh_luy",
   "rank": 1,
   "roles": [
    "tank"
   ],
   "fx": {
    "armor": 5
   },
   "description": "Giáp +5"
  },
  "secondary": "<div class=\"gs-metric\" data-tip=\"Chỉ số gốc so với trung bình cùng loại quân · +18%\" tabindex=\"0\"><dt>Hồi nộ</dt><dd>3,1/s</dd></div><div class=\"gs-metric\" data-tip=\"Chỉ số gốc so với trung bình cùng loại quân · -3%\" tabindex=\"0\"><dt>Tốc chạy</dt><dd>121/s</dd></div><div class=\"gs-metric\" data-metric-tip=\"Tầm đánh thường\" tabindex=\"0\"><dt>Tầm đánh</dt><dd>230</dd></div><div class=\"gs-metric\" data-metric-tip=\"Nền 10% + thiên phú, thẻ. Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Tỉ lệ chí mạng</dt><dd>10%</dd></div><div class=\"gs-metric\" data-metric-tip=\"Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Sát thương chí mạng</dt><dd>160%</dd></div><div class=\"gs-metric\" data-metric-tip=\"Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Né tránh</dt><dd>0%</dd></div>"
 },
 "nongbinh": {
  "age": 39,
  "baseDelta": {
   "hp": 8,
   "attack": 10,
   "armor": -9,
   "attackRate": -20,
   "moveSpeed": -14,
   "rageRate": -18
  },
  "attackRate": 0.6,
  "growthRanks": {
   "hp": "D",
   "attack": "C",
   "armor": "D",
   "speed": "C"
  },
  "mental": 3,
  "physique": 4,
  "innateTalent": {
   "id": "khat_mau1",
   "name": "Khát Máu I",
   "family": "khat_mau",
   "rank": 1,
   "roles": [
    "melee"
   ],
   "fx": {
    "ls": 0.08
   },
   "description": "Hút máu +8%"
  },
  "secondary": "<div class=\"gs-metric\" data-tip=\"Chỉ số gốc so với trung bình cùng loại quân · -18%\" tabindex=\"0\"><dt>Hồi nộ</dt><dd>2/s</dd></div><div class=\"gs-metric\" data-tip=\"Chỉ số gốc so với trung bình cùng loại quân · -14%\" tabindex=\"0\"><dt>Tốc chạy</dt><dd>138/s</dd></div><div class=\"gs-metric\" data-metric-tip=\"Tầm đánh thường\" tabindex=\"0\"><dt>Tầm đánh</dt><dd>175</dd></div><div class=\"gs-metric\" data-metric-tip=\"Nền 10% + thiên phú, thẻ. Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Tỉ lệ chí mạng</dt><dd>10%</dd></div><div class=\"gs-metric\" data-metric-tip=\"Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Sát thương chí mạng</dt><dd>160%</dd></div><div class=\"gs-metric\" data-metric-tip=\"Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Né tránh</dt><dd>0%</dd></div>"
 },
 "cungthu": {
  "age": 26,
  "baseDelta": {
   "hp": 2,
   "attack": 3,
   "armor": 17,
   "attackRate": -14,
   "moveSpeed": -20,
   "rageRate": 19
  },
  "attackRate": 0.7,
  "growthRanks": {
   "hp": "B",
   "attack": "D",
   "armor": "D",
   "speed": "C"
  },
  "mental": 4,
  "physique": 3,
  "innateTalent": {
   "id": "mat_ung3",
   "name": "Mắt Ưng III",
   "family": "mat_ung",
   "rank": 3,
   "roles": [
    "ranged"
   ],
   "fx": {
    "crit": 0.22
   },
   "description": "Chí mạng +22%"
  },
  "secondary": "<div class=\"gs-metric\" data-tip=\"Chỉ số gốc so với trung bình cùng loại quân · +19%\" tabindex=\"0\"><dt>Hồi nộ</dt><dd>2,9/s</dd></div><div class=\"gs-metric\" data-tip=\"Chỉ số gốc so với trung bình cùng loại quân · -20%\" tabindex=\"0\"><dt>Tốc chạy</dt><dd>128/s</dd></div><div class=\"gs-metric\" data-metric-tip=\"Tầm đánh thường\" tabindex=\"0\"><dt>Tầm đánh</dt><dd>1.280</dd></div><div class=\"gs-metric\" data-metric-tip=\"Nền 10% + thiên phú, thẻ. Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Tỉ lệ chí mạng</dt><dd>32%</dd></div><div class=\"gs-metric\" data-metric-tip=\"Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Sát thương chí mạng</dt><dd>160%</dd></div><div class=\"gs-metric\" data-metric-tip=\"Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Né tránh</dt><dd>0%</dd></div>"
 },
 "thaythuoc": {
  "age": 31,
  "baseDelta": {
   "hp": 13,
   "attack": -14,
   "armor": 2,
   "attackRate": 1,
   "moveSpeed": -3,
   "rageRate": 17
  },
  "attackRate": 0.7,
  "growthRanks": {
   "hp": "C",
   "attack": "B",
   "armor": "B",
   "speed": "C"
  },
  "mental": 2,
  "physique": 1,
  "innateTalent": {
   "id": "de_tinh2",
   "name": "Dễ Tính II",
   "family": "de_tinh",
   "rank": 2,
   "roles": null,
   "fx": {
    "wage": 0.8
   },
   "description": "Lương -20%"
  },
  "secondary": "<div class=\"gs-metric\" data-tip=\"Chỉ số gốc so với trung bình cùng loại quân · +17%\" tabindex=\"0\"><dt>Hồi nộ</dt><dd>2,9/s</dd></div><div class=\"gs-metric\" data-tip=\"Chỉ số gốc so với trung bình cùng loại quân · -3%\" tabindex=\"0\"><dt>Tốc chạy</dt><dd>141/s</dd></div><div class=\"gs-metric\" data-metric-tip=\"Tầm đánh thường\" tabindex=\"0\"><dt>Tầm đánh</dt><dd>1.000</dd></div><div class=\"gs-metric\" data-metric-tip=\"Nền 10% + thiên phú, thẻ. Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Tỉ lệ chí mạng</dt><dd>10%</dd></div><div class=\"gs-metric\" data-metric-tip=\"Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Sát thương chí mạng</dt><dd>160%</dd></div><div class=\"gs-metric\" data-metric-tip=\"Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Né tránh</dt><dd>0%</dd></div>"
 },
 "dovat": {
  "age": 30,
  "baseDelta": {
   "hp": 14,
   "attack": 10,
   "armor": 8,
   "attackRate": -17,
   "moveSpeed": -20,
   "rageRate": 12
  },
  "attackRate": 0.6,
  "growthRanks": {
   "hp": "D",
   "attack": "C",
   "armor": "C",
   "speed": "C"
  },
  "mental": 4,
  "physique": 3,
  "innateTalent": {
   "id": "sang_da1",
   "name": "Sáng Dạ I",
   "family": "sang_da",
   "rank": 1,
   "roles": null,
   "fx": {
    "xp": 0.2
   },
   "description": "XP +20%"
  },
  "secondary": "<div class=\"gs-metric\" data-tip=\"Chỉ số gốc so với trung bình cùng loại quân · +12%\" tabindex=\"0\"><dt>Hồi nộ</dt><dd>3/s</dd></div><div class=\"gs-metric\" data-tip=\"Chỉ số gốc so với trung bình cùng loại quân · -20%\" tabindex=\"0\"><dt>Tốc chạy</dt><dd>104/s</dd></div><div class=\"gs-metric\" data-metric-tip=\"Tầm đánh thường\" tabindex=\"0\"><dt>Tầm đánh</dt><dd>160</dd></div><div class=\"gs-metric\" data-metric-tip=\"Nền 10% + thiên phú, thẻ. Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Tỉ lệ chí mạng</dt><dd>10%</dd></div><div class=\"gs-metric\" data-metric-tip=\"Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Sát thương chí mạng</dt><dd>160%</dd></div><div class=\"gs-metric\" data-metric-tip=\"Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Né tránh</dt><dd>0%</dd></div>"
 },
 "songkiem": {
  "age": 17,
  "baseDelta": {
   "hp": 3,
   "attack": -12,
   "armor": 2,
   "attackRate": 11,
   "moveSpeed": -13,
   "rageRate": -3
  },
  "attackRate": 0.9,
  "growthRanks": {
   "hp": "B",
   "attack": "D",
   "armor": "B",
   "speed": "C"
  },
  "mental": 3,
  "physique": 3,
  "innateTalent": {
   "id": "lieu_mang1",
   "name": "Liều Mạng I",
   "family": "lieu_mang",
   "rank": 1,
   "roles": null,
   "fx": {
    "dmg": 0.12,
    "hp": -0.05
   },
   "description": "Công +12% · Máu -5%"
  },
  "secondary": "<div class=\"gs-metric\" data-tip=\"Chỉ số gốc so với trung bình cùng loại quân · -3%\" tabindex=\"0\"><dt>Hồi nộ</dt><dd>2,7/s</dd></div><div class=\"gs-metric\" data-tip=\"Chỉ số gốc so với trung bình cùng loại quân · -13%\" tabindex=\"0\"><dt>Tốc chạy</dt><dd>165/s</dd></div><div class=\"gs-metric\" data-metric-tip=\"Tầm đánh thường\" tabindex=\"0\"><dt>Tầm đánh</dt><dd>250</dd></div><div class=\"gs-metric\" data-metric-tip=\"Nền 10% + thiên phú, thẻ. Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Tỉ lệ chí mạng</dt><dd>10%</dd></div><div class=\"gs-metric\" data-metric-tip=\"Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Sát thương chí mạng</dt><dd>160%</dd></div><div class=\"gs-metric\" data-metric-tip=\"Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Né tránh</dt><dd>0%</dd></div>"
 },
 "lienchau": {
  "age": 23,
  "baseDelta": {
   "hp": 14,
   "attack": 6,
   "armor": -11,
   "attackRate": 8,
   "moveSpeed": 20,
   "rageRate": -9
  },
  "attackRate": 0.9,
  "growthRanks": {
   "hp": "C",
   "attack": "D",
   "armor": "C",
   "speed": "B"
  },
  "mental": 3,
  "physique": 3,
  "innateTalent": {
   "id": "lieu_mang1",
   "name": "Liều Mạng I",
   "family": "lieu_mang",
   "rank": 1,
   "roles": null,
   "fx": {
    "dmg": 0.12,
    "hp": -0.05
   },
   "description": "Công +12% · Máu -5%"
  },
  "secondary": "<div class=\"gs-metric\" data-tip=\"Chỉ số gốc so với trung bình cùng loại quân · -9%\" tabindex=\"0\"><dt>Hồi nộ</dt><dd>1,8/s</dd></div><div class=\"gs-metric\" data-tip=\"Chỉ số gốc so với trung bình cùng loại quân · +20%\" tabindex=\"0\"><dt>Tốc chạy</dt><dd>186/s</dd></div><div class=\"gs-metric\" data-metric-tip=\"Tầm đánh thường\" tabindex=\"0\"><dt>Tầm đánh</dt><dd>1.150</dd></div><div class=\"gs-metric\" data-metric-tip=\"Nền 10% + thiên phú, thẻ. Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Tỉ lệ chí mạng</dt><dd>10%</dd></div><div class=\"gs-metric\" data-metric-tip=\"Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Sát thương chí mạng</dt><dd>160%</dd></div><div class=\"gs-metric\" data-metric-tip=\"Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Né tránh</dt><dd>0%</dd></div>"
 },
 "trongtran": {
  "age": 32,
  "baseDelta": {
   "hp": 0,
   "attack": 17,
   "armor": 9,
   "attackRate": 1,
   "moveSpeed": -2,
   "rageRate": 19
  },
  "attackRate": 0.7,
  "growthRanks": {
   "hp": "B",
   "attack": "B",
   "armor": "D",
   "speed": "C"
  },
  "mental": 4,
  "physique": 4,
  "innateTalent": {
   "id": "de_tinh1",
   "name": "Dễ Tính I",
   "family": "de_tinh",
   "rank": 1,
   "roles": null,
   "fx": {
    "wage": 0.9
   },
   "description": "Lương -10%"
  },
  "secondary": "<div class=\"gs-metric\" data-tip=\"Chỉ số gốc so với trung bình cùng loại quân · +19%\" tabindex=\"0\"><dt>Hồi nộ</dt><dd>3/s</dd></div><div class=\"gs-metric\" data-tip=\"Chỉ số gốc so với trung bình cùng loại quân · -2%\" tabindex=\"0\"><dt>Tốc chạy</dt><dd>142/s</dd></div><div class=\"gs-metric\" data-metric-tip=\"Tầm đánh thường\" tabindex=\"0\"><dt>Tầm đánh</dt><dd>650</dd></div><div class=\"gs-metric\" data-metric-tip=\"Nền 10% + thiên phú, thẻ. Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Tỉ lệ chí mạng</dt><dd>10%</dd></div><div class=\"gs-metric\" data-metric-tip=\"Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Sát thương chí mạng</dt><dd>160%</dd></div><div class=\"gs-metric\" data-metric-tip=\"Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Né tránh</dt><dd>0%</dd></div>"
 },
 "giaodai": {
  "age": 30,
  "baseDelta": {
   "hp": 5,
   "attack": 2,
   "armor": -17,
   "attackRate": -1,
   "moveSpeed": -7,
   "rageRate": 3
  },
  "attackRate": 0.8,
  "growthRanks": {
   "hp": "B",
   "attack": "D",
   "armor": "C",
   "speed": "C"
  },
  "mental": 5,
  "physique": 3,
  "innateTalent": {
   "id": "thu_linh1",
   "name": "Thủ Lĩnh I",
   "family": "thu_linh",
   "rank": 1,
   "roles": null,
   "fx": {
    "team": {
     "dmg": 0.05
    }
   },
   "description": "Cả đội · Công +5%"
  },
  "secondary": "<div class=\"gs-metric\" data-tip=\"Chỉ số gốc so với trung bình cùng loại quân · +3%\" tabindex=\"0\"><dt>Hồi nộ</dt><dd>2,4/s</dd></div><div class=\"gs-metric\" data-tip=\"Chỉ số gốc so với trung bình cùng loại quân · -7%\" tabindex=\"0\"><dt>Tốc chạy</dt><dd>145/s</dd></div><div class=\"gs-metric\" data-metric-tip=\"Tầm đánh thường\" tabindex=\"0\"><dt>Tầm đánh</dt><dd>390</dd></div><div class=\"gs-metric\" data-metric-tip=\"Nền 10% + thiên phú, thẻ. Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Tỉ lệ chí mạng</dt><dd>10%</dd></div><div class=\"gs-metric\" data-metric-tip=\"Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Sát thương chí mạng</dt><dd>160%</dd></div><div class=\"gs-metric\" data-metric-tip=\"Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Né tránh</dt><dd>0%</dd></div>"
 },
 "phuthuyen": {
  "age": 31,
  "baseDelta": {
   "hp": 19,
   "attack": -16,
   "armor": -2,
   "attackRate": -13,
   "moveSpeed": 12,
   "rageRate": 6
  },
  "attackRate": 0.6,
  "growthRanks": {
   "hp": "C",
   "attack": "B",
   "armor": "B",
   "speed": "B"
  },
  "mental": 3,
  "physique": 3,
  "innateTalent": {
   "id": "tre_lau2",
   "name": "Trẻ Lâu II",
   "family": "tre_lau",
   "rank": 2,
   "roles": null,
   "fx": {
    "age": 2
   },
   "description": "Năm hoãn suy tuổi +2"
  },
  "secondary": "<div class=\"gs-metric\" data-tip=\"Chỉ số gốc so với trung bình cùng loại quân · +6%\" tabindex=\"0\"><dt>Hồi nộ</dt><dd>2,4/s</dd></div><div class=\"gs-metric\" data-tip=\"Chỉ số gốc so với trung bình cùng loại quân · +12%\" tabindex=\"0\"><dt>Tốc chạy</dt><dd>157/s</dd></div><div class=\"gs-metric\" data-metric-tip=\"Tầm đánh thường\" tabindex=\"0\"><dt>Tầm đánh</dt><dd>245</dd></div><div class=\"gs-metric\" data-metric-tip=\"Nền 10% + thiên phú, thẻ. Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Tỉ lệ chí mạng</dt><dd>10%</dd></div><div class=\"gs-metric\" data-metric-tip=\"Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Sát thương chí mạng</dt><dd>160%</dd></div><div class=\"gs-metric\" data-metric-tip=\"Không áp dụng cho tuyệt chiêu\" tabindex=\"0\"><dt>Né tránh</dt><dd>0%</dd></div>"
 }
}
// 18/12: vai, mô tả chiêu và hướng build đọc trực tiếp từ game60-data (catalog), cùng nguồn với giao diện main;
// dossierSamples chỉ còn số mẫu của đấu sĩ minh họa (tuổi, độ lệch chỉ số, thiên phú mẫu, chỉ số phụ).
const dossiers=new Proxy(dossierSamples,{get(o,k){const s=o[k];if(!s||typeof k!=='string')return s;const c=BQGame60.D.catalog.find(x=>x.unitTypeId===k);return c?{...s,role:c.role,skills:kitText(c),directions:c.directions}:s}});
