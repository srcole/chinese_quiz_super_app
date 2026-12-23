-- Reviewed vocabulary collocations. Safe to rerun.
-- Updates only the collocation key on matching word payloads; no schema change.
BEGIN;
WITH reviewed AS (
  SELECT * FROM jsonb_to_recordset($collocations$
[
  {
    "id": "1",
    "chinese": "房贷",
    "common_collocations": "申请房贷;偿还房贷;房贷利率"
  },
  {
    "id": "2",
    "chinese": "白天",
    "common_collocations": "白天上班;白天出门;大白天"
  },
  {
    "id": "3",
    "chinese": "组成",
    "common_collocations": "组成部分;由…组成;组成团队"
  },
  {
    "id": "4",
    "chinese": "组合",
    "common_collocations": "词语组合;自由组合;组合起来"
  },
  {
    "id": "5",
    "chinese": "保险",
    "common_collocations": "买保险;保险公司;购买保险"
  },
  {
    "id": "6",
    "chinese": "保险箱",
    "common_collocations": "打开保险箱;保险箱密码;把钱放进保险箱"
  },
  {
    "id": "7",
    "chinese": "最初",
    "common_collocations": "最初的想法;最初的计划;最初阶段"
  },
  {
    "id": "8",
    "chinese": "离婚",
    "common_collocations": "办理离婚;离婚手续;离婚协议"
  },
  {
    "id": "9",
    "chinese": "创业",
    "common_collocations": "创业项目;自主创业;创业公司"
  },
  {
    "id": "10",
    "chinese": "周一",
    "common_collocations": "周一上午;下周一;每周一"
  },
  {
    "id": "11",
    "chinese": "一月",
    "common_collocations": "一月初;一月份;一月中旬"
  },
  {
    "id": "12",
    "chinese": "黄金",
    "common_collocations": "黄金价格;黄金首饰;购买黄金"
  },
  {
    "id": "13",
    "chinese": "开关",
    "common_collocations": "打开开关;电源开关;关闭开关"
  },
  {
    "id": "14",
    "chinese": "多少",
    "common_collocations": "多少钱;多少人;多少时间"
  },
  {
    "id": "15",
    "chinese": "黄油",
    "common_collocations": "涂黄油;黄油面包;融化黄油"
  },
  {
    "id": "16",
    "chinese": "传言",
    "common_collocations": "散布传言;传言四起;否认传言"
  },
  {
    "id": "17",
    "chinese": "半岛",
    "common_collocations": "朝鲜半岛;半岛地区;半岛南部"
  },
  {
    "id": "18",
    "chinese": "糖尿病",
    "common_collocations": "糖尿病患者;预防糖尿病;患糖尿病"
  },
  {
    "id": "19",
    "chinese": "担心",
    "common_collocations": "不用担心;担心安全;担心孩子"
  },
  {
    "id": "20",
    "chinese": "尿布",
    "common_collocations": "换尿布;纸尿布;尿布湿了"
  },
  {
    "id": "21",
    "chinese": "危机",
    "common_collocations": "金融危机;面临危机;化解危机"
  },
  {
    "id": "22",
    "chinese": "说服",
    "common_collocations": "说服别人;难以说服;说服家人"
  },
  {
    "id": "23",
    "chinese": "拉肚子",
    "common_collocations": "一直拉肚子;吃坏东西拉肚子;拉肚子了"
  },
  {
    "id": "24",
    "chinese": "会计",
    "common_collocations": "会计师;会计工作;会计事务所"
  },
  {
    "id": "25",
    "chinese": "家具",
    "common_collocations": "购买家具;实木家具;家具店"
  },
  {
    "id": "26",
    "chinese": "玩具",
    "common_collocations": "儿童玩具;玩具店;买玩具"
  },
  {
    "id": "27",
    "chinese": "厨具",
    "common_collocations": "购买厨具;不锈钢厨具;厨具用品"
  },
  {
    "id": "28",
    "chinese": "餐具",
    "common_collocations": "餐具套装;消毒餐具;一次性餐具"
  },
  {
    "id": "29",
    "chinese": "推迟",
    "common_collocations": "推迟计划;推迟会议;推迟出发"
  },
  {
    "id": "30",
    "chinese": "秘书",
    "common_collocations": "秘书处;行政秘书;担任秘书"
  },
  {
    "id": "31",
    "chinese": "日记",
    "common_collocations": "写日记;日记本;翻看日记"
  },
  {
    "id": "32",
    "chinese": "爱国",
    "common_collocations": "爱国主义;爱国情怀;爱国精神"
  },
  {
    "id": "33",
    "chinese": "自大",
    "common_collocations": "自高自大;骄傲自大;狂妄自大"
  },
  {
    "id": "34",
    "chinese": "天真",
    "common_collocations": "天真可爱;天真无邪;想法天真"
  },
  {
    "id": "35",
    "chinese": "完美",
    "common_collocations": "完美无缺;追求完美;完美结局"
  },
  {
    "id": "36",
    "chinese": "可爱",
    "common_collocations": "可爱极了;可爱的小狗;非常可爱"
  },
  {
    "id": "37",
    "chinese": "可信",
    "common_collocations": "可信的消息;真实可信;不太可信"
  },
  {
    "id": "38",
    "chinese": "可行",
    "common_collocations": "切实可行;可行方案;是否可行"
  },
  {
    "id": "39",
    "chinese": "可回收",
    "common_collocations": "可回收垃圾;可回收材料;可回收物"
  },
  {
    "id": "40",
    "chinese": "现代",
    "common_collocations": "现代社会;现代生活;现代科技"
  },
  {
    "id": "41",
    "chinese": "易燃",
    "common_collocations": "易燃物品;易燃材料;易燃气体"
  },
  {
    "id": "42",
    "chinese": "易爆",
    "common_collocations": "易燃易爆;易爆物品;易爆气体"
  },
  {
    "id": "43",
    "chinese": "三角形",
    "common_collocations": "画三角形;等边三角形;三角形面积"
  },
  {
    "id": "44",
    "chinese": "六边形",
    "common_collocations": "正六边形;画六边形;六边形的边"
  },
  {
    "id": "45",
    "chinese": "楼梯",
    "common_collocations": "上楼梯;楼梯间;走楼梯"
  },
  {
    "id": "46",
    "chinese": "电梯",
    "common_collocations": "乘电梯;电梯门;坐电梯"
  },
  {
    "id": "47",
    "chinese": "电池",
    "common_collocations": "更换电池;电池电量;充电电池"
  },
  {
    "id": "48",
    "chinese": "电脑",
    "common_collocations": "打开电脑;电脑屏幕;用电脑"
  },
  {
    "id": "49",
    "chinese": "地理",
    "common_collocations": "地理位置;地理环境;地理知识"
  },
  {
    "id": "50",
    "chinese": "受欢迎",
    "common_collocations": "很受欢迎;广受欢迎;深受欢迎"
  },
  {
    "id": "51",
    "chinese": "假装",
    "common_collocations": "假装不知道;假装没看见;假装生病"
  },
  {
    "id": "52",
    "chinese": "约会",
    "common_collocations": "约会对象;约会地点;出去约会"
  },
  {
    "id": "53",
    "chinese": "手术",
    "common_collocations": "做手术;手术室;接受手术"
  },
  {
    "id": "54",
    "chinese": "实验",
    "common_collocations": "做实验;实验结果;科学实验"
  },
  {
    "id": "55",
    "chinese": "实验室",
    "common_collocations": "实验室设备;进入实验室;实验室安全"
  },
  {
    "id": "56",
    "chinese": "观众",
    "common_collocations": "现场观众;观众席;吸引观众"
  },
  {
    "id": "57",
    "chinese": "新闻",
    "common_collocations": "新闻报道;新闻媒体;看新闻"
  },
  {
    "id": "58",
    "chinese": "公平",
    "common_collocations": "公平竞争;公平对待;公平公正"
  },
  {
    "id": "59",
    "chinese": "和平",
    "common_collocations": "维护和平;和平共处;世界和平"
  },
  {
    "id": "60",
    "chinese": "紧张",
    "common_collocations": "感到紧张;气氛紧张;非常紧张"
  },
  {
    "id": "61",
    "chinese": "接近",
    "common_collocations": "接近目标;逐渐接近;接近真相"
  },
  {
    "id": "62",
    "chinese": "带走",
    "common_collocations": "被带走;带走孩子;把东西带走"
  },
  {
    "id": "63",
    "chinese": "拿铁",
    "common_collocations": "冰拿铁;燕麦拿铁;一杯拿铁"
  },
  {
    "id": "64",
    "chinese": "利用",
    "common_collocations": "利用时间;充分利用;利用机会"
  },
  {
    "id": "65",
    "chinese": "品牌",
    "common_collocations": "知名品牌;品牌价值;品牌形象"
  },
  {
    "id": "66",
    "chinese": "圣诞",
    "common_collocations": "圣诞节;圣诞礼物;圣诞假期"
  },
  {
    "id": "67",
    "chinese": "错过",
    "common_collocations": "错过机会;错过末班车;错过约会"
  },
  {
    "id": "68",
    "chinese": "随时",
    "common_collocations": "随时联系;随时可以;随时准备"
  },
  {
    "id": "69",
    "chinese": "炸弹",
    "common_collocations": "炸弹爆炸;炸弹袭击;拆除炸弹"
  },
  {
    "id": "70",
    "chinese": "速度",
    "common_collocations": "提高速度;速度很快;行驶速度"
  },
  {
    "id": "71",
    "chinese": "角度",
    "common_collocations": "不同角度;拍摄角度;换个角度"
  },
  {
    "id": "72",
    "chinese": "温度",
    "common_collocations": "室内温度;温度升高;测量温度"
  },
  {
    "id": "73",
    "chinese": "力度",
    "common_collocations": "加大力度;力度不够;打击力度"
  },
  {
    "id": "74",
    "chinese": "深度",
    "common_collocations": "水的深度;深度分析;深度学习"
  },
  {
    "id": "75",
    "chinese": "制度",
    "common_collocations": "管理制度;制度建设;完善制度"
  },
  {
    "id": "76",
    "chinese": "排队",
    "common_collocations": "排队等候;排队买票;排队结账"
  },
  {
    "id": "77",
    "chinese": "排球",
    "common_collocations": "打排球;排球比赛;排球运动员"
  },
  {
    "id": "78",
    "chinese": "排名",
    "common_collocations": "排名第一;世界排名;排名靠前"
  },
  {
    "id": "79",
    "chinese": "排练",
    "common_collocations": "排练节目;舞台排练;认真排练"
  },
  {
    "id": "80",
    "chinese": "牛排",
    "common_collocations": "煎牛排;牛排套餐;一份牛排"
  },
  {
    "id": "81",
    "chinese": "排骨",
    "common_collocations": "红烧排骨;排骨汤;炖排骨"
  },
  {
    "id": "82",
    "chinese": "猪排",
    "common_collocations": "炸猪排;猪排饭;煎猪排"
  },
  {
    "id": "83",
    "chinese": "足球",
    "common_collocations": "踢足球;足球比赛;足球运动员"
  },
  {
    "id": "84",
    "chinese": "棒球",
    "common_collocations": "打棒球;棒球场;棒球比赛"
  },
  {
    "id": "85",
    "chinese": "球场",
    "common_collocations": "足球场;球场上;走进球场"
  },
  {
    "id": "86",
    "chinese": "网球",
    "common_collocations": "打网球;网球场;网球比赛"
  },
  {
    "id": "87",
    "chinese": "环球",
    "common_collocations": "环球旅行;环球影城;环球航行"
  },
  {
    "id": "88",
    "chinese": "气球",
    "common_collocations": "吹气球;气球爆了;彩色气球"
  },
  {
    "id": "89",
    "chinese": "人物",
    "common_collocations": "历史人物;主要人物;人物形象"
  },
  {
    "id": "90",
    "chinese": "傻瓜",
    "common_collocations": "傻瓜相机;你这个傻瓜;别当傻瓜"
  },
  {
    "id": "91",
    "chinese": "公里",
    "common_collocations": "十公里;每小时一百公里;公里数"
  },
  {
    "id": "92",
    "chinese": "英里",
    "common_collocations": "几英里;英里数;每小时六十英里"
  },
  {
    "id": "93",
    "chinese": "菜单",
    "common_collocations": "查看菜单;电子菜单;菜单上的菜"
  },
  {
    "id": "94",
    "chinese": "地址",
    "common_collocations": "填写地址;详细地址;联系地址"
  },
  {
    "id": "95",
    "chinese": "地狱",
    "common_collocations": "下地狱;人间地狱;地狱般的生活"
  },
  {
    "id": "96",
    "chinese": "网站",
    "common_collocations": "官方网站;网站链接;浏览网站"
  },
  {
    "id": "97",
    "chinese": "十一长假",
    "common_collocations": "十一长假期间;十一长假出游;十一长假结束"
  },
  {
    "id": "98",
    "chinese": "游乐场",
    "common_collocations": "儿童游乐场;去游乐场;游乐场门票"
  },
  {
    "id": "99",
    "chinese": "共产主义",
    "common_collocations": "共产主义社会;共产主义理想;共产主义运动"
  },
  {
    "id": "100",
    "chinese": "舞台",
    "common_collocations": "登上舞台;舞台表演;舞台灯光"
  },
  {
    "id": "101",
    "chinese": "无聊",
    "common_collocations": "觉得无聊;无聊透顶;无聊的话题"
  },
  {
    "id": "102",
    "chinese": "同志",
    "common_collocations": "同志们;革命同志;老同志"
  },
  {
    "id": "103",
    "chinese": "海军",
    "common_collocations": "海军舰艇;海军基地;加入海军"
  },
  {
    "id": "104",
    "chinese": "空军",
    "common_collocations": "空军基地;空军飞行员;加入空军"
  },
  {
    "id": "105",
    "chinese": "安心",
    "common_collocations": "安心工作;让人安心;安心睡觉"
  },
  {
    "id": "106",
    "chinese": "方块",
    "common_collocations": "方块字;俄罗斯方块;小方块"
  },
  {
    "id": "107",
    "chinese": "俄罗斯方块",
    "common_collocations": "玩俄罗斯方块;俄罗斯方块游戏;俄罗斯方块比赛"
  },
  {
    "id": "108",
    "chinese": "全面",
    "common_collocations": "全面发展;全面了解;全面提高"
  },
  {
    "id": "109",
    "chinese": "争论",
    "common_collocations": "引发争论;激烈争论;展开争论"
  },
  {
    "id": "110",
    "chinese": "重视",
    "common_collocations": "高度重视;值得重视;重视教育"
  },
  {
    "id": "111",
    "chinese": "弯路",
    "common_collocations": "走弯路;少走弯路;绕了弯路"
  },
  {
    "id": "112",
    "chinese": "看情况",
    "common_collocations": "具体看情况;还得看情况;看情况再说"
  },
  {
    "id": "113",
    "chinese": "十分",
    "common_collocations": "十分重要;十分高兴;十分感谢"
  },
  {
    "id": "114",
    "chinese": "指南",
    "common_collocations": "使用指南;旅行指南;操作指南"
  },
  {
    "id": "115",
    "chinese": "指南针",
    "common_collocations": "使用指南针;指南针指针;电子指南针"
  },
  {
    "id": "116",
    "chinese": "病毒",
    "common_collocations": "病毒感染;电脑病毒;传播病毒"
  },
  {
    "id": "117",
    "chinese": "咖啡因",
    "common_collocations": "含咖啡因;咖啡因含量;摄入咖啡因"
  },
  {
    "id": "118",
    "chinese": "衣柜",
    "common_collocations": "打开衣柜;衣柜门;整理衣柜"
  },
  {
    "id": "119",
    "chinese": "地道",
    "common_collocations": "地道美食;说得地道;地道的北京话"
  },
  {
    "id": "120",
    "chinese": "小心眼",
    "common_collocations": "别那么小心眼;小心眼的人;有点小心眼"
  },
  {
    "id": "121",
    "chinese": "毛病",
    "common_collocations": "老毛病;挑毛病;改掉毛病"
  },
  {
    "id": "122",
    "chinese": "世纪",
    "common_collocations": "二十一世纪;世纪之交;上个世纪"
  },
  {
    "id": "123",
    "chinese": "具体",
    "common_collocations": "具体问题;具体情况;具体说明"
  },
  {
    "id": "124",
    "chinese": "俱乐部",
    "common_collocations": "健身俱乐部;俱乐部会员;加入俱乐部"
  },
  {
    "id": "125",
    "chinese": "决赛",
    "common_collocations": "进入决赛;决赛阶段;总决赛"
  },
  {
    "id": "126",
    "chinese": "几十",
    "common_collocations": "几十个人;几十块钱;几十年"
  },
  {
    "id": "127",
    "chinese": "才能",
    "common_collocations": "才能出众;发挥才能;展示才能"
  },
  {
    "id": "128",
    "chinese": "重量",
    "common_collocations": "减轻重量;重量单位;测量重量"
  },
  {
    "id": "129",
    "chinese": "行李",
    "common_collocations": "收拾行李;托运行李;随身行李"
  },
  {
    "id": "130",
    "chinese": "行李箱",
    "common_collocations": "打开行李箱;行李箱里;整理行李箱"
  },
  {
    "id": "131",
    "chinese": "成人",
    "common_collocations": "成人教育;成人票;成人世界"
  },
  {
    "id": "132",
    "chinese": "好转",
    "common_collocations": "病情好转;情况好转;逐渐好转"
  },
  {
    "id": "133",
    "chinese": "主动",
    "common_collocations": "主动联系;采取主动;主动提出"
  },
  {
    "id": "134",
    "chinese": "主观",
    "common_collocations": "主观判断;主观感受;主观意识"
  },
  {
    "id": "135",
    "chinese": "同事",
    "common_collocations": "同事之间;老同事;和同事聊天"
  },
  {
    "id": "136",
    "chinese": "主题",
    "common_collocations": "主题活动;文章主题;围绕主题"
  },
  {
    "id": "137",
    "chinese": "得知",
    "common_collocations": "得知消息;得知真相;得知结果"
  },
  {
    "id": "138",
    "chinese": "立马",
    "common_collocations": "立马出发;立马解决;立马回来"
  },
  {
    "id": "139",
    "chinese": "装修",
    "common_collocations": "房屋装修;重新装修;装修风格"
  },
  {
    "id": "140",
    "chinese": "重新装修",
    "common_collocations": "房子重新装修;店面重新装修;决定重新装修"
  },
  {
    "id": "141",
    "chinese": "自动",
    "common_collocations": "自动驾驶;自动关机;自动更新"
  },
  {
    "id": "142",
    "chinese": "自觉",
    "common_collocations": "自觉排队;自觉遵守;自觉行动"
  },
  {
    "id": "143",
    "chinese": "自私",
    "common_collocations": "自私自利;表现自私;自私的行为"
  },
  {
    "id": "144",
    "chinese": "自由",
    "common_collocations": "人身自由;自由选择;自由活动"
  },
  {
    "id": "145",
    "chinese": "自愿",
    "common_collocations": "自愿参加;自愿报名;完全自愿"
  },
  {
    "id": "146",
    "chinese": "大写",
    "common_collocations": "大写字母;首字母大写;全部大写"
  },
  {
    "id": "147",
    "chinese": "字母",
    "common_collocations": "英文字母;字母表;字母顺序"
  },
  {
    "id": "148",
    "chinese": "字幕",
    "common_collocations": "打开字幕;中文字幕;添加字幕"
  },
  {
    "id": "149",
    "chinese": "意见",
    "common_collocations": "发表意见;征求意见;听取意见"
  },
  {
    "id": "150",
    "chinese": "创始人",
    "common_collocations": "公司创始人;联合创始人;创始人之一"
  },
  {
    "id": "151",
    "chinese": "总理",
    "common_collocations": "国务院总理;总理办公室;总理讲话"
  },
  {
    "id": "152",
    "chinese": "总统",
    "common_collocations": "美国总统;总统选举;当选总统"
  },
  {
    "id": "153",
    "chinese": "鼠疫",
    "common_collocations": "鼠疫疫情;预防鼠疫;鼠疫疫苗"
  },
  {
    "id": "154",
    "chinese": "鼠标",
    "common_collocations": "移动鼠标;鼠标点击;无线鼠标"
  },
  {
    "id": "155",
    "chinese": "田鼠",
    "common_collocations": "田鼠洞;捕捉田鼠;田鼠泛滥"
  },
  {
    "id": "156",
    "chinese": "袋鼠",
    "common_collocations": "袋鼠妈妈;袋鼠宝宝;袋鼠跳跃"
  },
  {
    "id": "157",
    "chinese": "松鼠",
    "common_collocations": "小松鼠;松鼠尾巴;松鼠吃坚果"
  },
  {
    "id": "158",
    "chinese": "花栗鼠",
    "common_collocations": "小花栗鼠;花栗鼠的条纹;花栗鼠宝宝"
  },
  {
    "id": "159",
    "chinese": "仓鼠",
    "common_collocations": "养仓鼠;小仓鼠;仓鼠笼"
  },
  {
    "id": "160",
    "chinese": "豚鼠",
    "common_collocations": "养豚鼠;实验豚鼠;豚鼠饲料"
  },
  {
    "id": "161",
    "chinese": "浣熊",
    "common_collocations": "小浣熊;浣熊幼崽;浣熊的尾巴"
  },
  {
    "id": "162",
    "chinese": "动物",
    "common_collocations": "野生动物;动物园;保护动物"
  },
  {
    "id": "163",
    "chinese": "飞虫",
    "common_collocations": "小飞虫;飞虫扑火;飞虫乱飞"
  },
  {
    "id": "164",
    "chinese": "长颈鹿",
    "common_collocations": "长颈鹿的脖子;长颈鹿宝宝;喂长颈鹿"
  },
  {
    "id": "165",
    "chinese": "狗熊",
    "common_collocations": "大狗熊;狗熊出没;狗熊冬眠"
  },
  {
    "id": "166",
    "chinese": "龙虾",
    "common_collocations": "小龙虾;龙虾尾;清蒸龙虾"
  },
  {
    "id": "167",
    "chinese": "小龙虾",
    "common_collocations": "麻辣小龙虾;吃小龙虾;小龙虾养殖"
  },
  {
    "id": "168",
    "chinese": "龙猫",
    "common_collocations": "宫崎骏的龙猫;龙猫电影;养龙猫"
  },
  {
    "id": "169",
    "chinese": "恐龙",
    "common_collocations": "恐龙化石;恐龙时代;恐龙灭绝"
  },
  {
    "id": "170",
    "chinese": "食人鱼",
    "common_collocations": "食人鱼群;食人鱼的牙齿;食人鱼电影"
  },
  {
    "id": "171",
    "chinese": "八爪鱼",
    "common_collocations": "烤八爪鱼;八爪鱼的触手;吃八爪鱼"
  },
  {
    "id": "172",
    "chinese": "山羊",
    "common_collocations": "山羊奶;山羊肉;山羊胡子"
  },
  {
    "id": "173",
    "chinese": "海象",
    "common_collocations": "海象的长牙;海象群;海象宝宝"
  },
  {
    "id": "174",
    "chinese": "黑猩猩",
    "common_collocations": "黑猩猩群;黑猩猩幼崽;研究黑猩猩"
  },
  {
    "id": "175",
    "chinese": "大猩猩",
    "common_collocations": "大猩猩幼崽;银背大猩猩;大猩猩的力量"
  },
  {
    "id": "176",
    "chinese": "郊狼",
    "common_collocations": "郊狼出没;郊狼嚎叫;郊狼群"
  },
  {
    "id": "177",
    "chinese": "河狸",
    "common_collocations": "河狸筑坝;河狸的尾巴;河狸家族"
  },
  {
    "id": "178",
    "chinese": "水母",
    "common_collocations": "水母触手;水母蜇人;发光水母"
  },
  {
    "id": "179",
    "chinese": "野牛",
    "common_collocations": "野牛群;美洲野牛;野牛奔跑"
  },
  {
    "id": "180",
    "chinese": "美洲虎",
    "common_collocations": "美洲虎的斑纹;美洲虎栖息地;野生美洲虎"
  }
]
$collocations$::jsonb) AS item(id text, chinese text, common_collocations text)
)
UPDATE public.study_content AS content
SET payload = jsonb_set(content.payload, '{common_collocations}',
                        to_jsonb(reviewed.common_collocations)),
    updated_at = now()
FROM reviewed
WHERE content.id = 'word:' || reviewed.id
  AND content.kind = 'word'
  AND content.active
  AND content.payload->>'chinese' = reviewed.chinese
  AND content.payload->>'part_of_speech' IS DISTINCT FROM 'sentence'
  AND content.payload->>'common_collocations' IS DISTINCT FROM reviewed.common_collocations;
COMMIT;
