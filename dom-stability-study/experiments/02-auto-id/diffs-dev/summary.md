# id 变化汇总（captures-dev）

单元格 = 变化数/对齐的 id 总数 (比例)；括号内 ref = 引用属性（aria-controls 等）变化数/对比数；+a/-b = 仅一侧出现的 id 数。


## 状态 init

| 库 | R1 vs R2 | R1 vs R3 | 弹层重开(R1 open1→open2) | 卸载重挂(R1 init→remount) |
|---|---|---|---|---|
| antd | 0/5 (0%); ref 0/4 | 1/5 (20%); ref 0/4; -0/+1 | - | 5/5 (100%); ref 4/4 |
| element-plus | 9/13 (69%); ref 3/7 | 8/12 (67%); ref 3/7; -1/+6 | - | 8/13 (62%); ref 3/7 |
| headless | 0/6 (0%); ref 0/4 | 6/6 (100%); ref 4/4; -0/+1 | - | 6/6 (100%); ref 4/4 |
| mui | 0/3 (0%); ref 0/1 | 3/3 (100%); ref 1/1; -0/+3 | - | 3/3 (100%); ref 1/1 |
| radix | 0/5 (0%); ref 0/4 | 5/5 (100%); ref 4/4 | - | 5/5 (100%); ref 4/4 |
| useid | 0/4 (0%); ref 0/5 | 4/4 (100%); ref 5/5; -0/+2 | - | 4/4 (100%); ref 5/5 |

## 状态 dropdown-open1

| 库 | R1 vs R2 | R1 vs R3 | 弹层重开(R1 open1→open2) | 卸载重挂(R1 init→remount) |
|---|---|---|---|---|
| antd | 0/8 (0%); ref 0/7 | 4/8 (50%); ref 3/7; -0/+1 | 0/8 (0%); ref 0/7 | - |
| element-plus | 9/13 (69%); ref 5/9 | 8/12 (67%); ref 5/9; -1/+6 | 0/13 (0%); ref 0/9 | - |
| headless | 0/10 (0%); ref 0/7 | 9/10 (90%); ref 7/7; -0/+1 | 2/10 (20%); ref 1/7 | - |
| mui | 0/5 (0%); ref 0/3 | 4/5 (80%); ref 3/3; -0/+3 | 0/5 (0%); ref 0/3 | - |
| radix | 0/8 (0%); ref 0/7 | 8/8 (100%); ref 7/7 | 2/8 (25%); ref 2/7 | - |
| useid | - | - | - | - |

## 状态 menu-open1

| 库 | R1 vs R2 | R1 vs R3 | 弹层重开(R1 open1→open2) | 卸载重挂(R1 init→remount) |
|---|---|---|---|---|
| antd | 0/8 (0%); ref 0/4 | 4/8 (50%); ref 0/4; -0/+1 | 0/8 (0%); ref 0/4 | - |
| element-plus | 9/13 (69%); ref 4/8 | 8/12 (67%); ref 4/8; -1/+6 | 0/13 (0%); ref 0/8 | - |
| headless | 0/10 (0%); ref 0/6 | 9/10 (90%); ref 6/6; -0/+1 | 2/10 (20%); ref 0/6 | - |
| mui | 0/3 (0%); ref 0/1 | 3/3 (100%); ref 1/1; -0/+3 | 0/3 (0%); ref 0/1 | - |
| radix | 0/6 (0%); ref 0/6 | 6/6 (100%); ref 6/6 | 0/6 (0%); ref 0/6 | - |
| useid | 0/5 (0%); ref 0/5 | 5/5 (100%); ref 5/5; -0/+2 | 0/5 (0%); ref 0/5 | - |

## 状态 navmenu-open1

| 库 | R1 vs R2 | R1 vs R3 | 弹层重开(R1 open1→open2) | 卸载重挂(R1 init→remount) |
|---|---|---|---|---|
| antd | - | - | - | - |
| element-plus | 9/13 (69%); ref 5/9 | 8/12 (67%); ref 5/9; -1/+6 | 0/13 (0%); ref 0/9 | - |
| headless | - | - | - | - |
| mui | - | - | - | - |
| radix | - | - | - | - |
| useid | - | - | - | - |

## 状态 tabs-b

| 库 | R1 vs R2 | R1 vs R3 | 弹层重开(R1 open1→open2) | 卸载重挂(R1 init→remount) |
|---|---|---|---|---|
| antd | 0/9 (0%); ref 0/5 | 4/9 (44%); ref 0/5; -0/+1 | - | - |
| element-plus | 9/13 (69%); ref 4/8 | 8/12 (67%); ref 4/8; -1/+6 | - | - |
| headless | 0/6 (0%); ref 0/4 | 6/6 (100%); ref 4/4; -0/+1 | - | - |
| mui | 0/3 (0%); ref 0/1 | 3/3 (100%); ref 1/1; -0/+3 | - | - |
| radix | 0/5 (0%); ref 0/4 | 5/5 (100%); ref 4/4 | - | - |
| useid | 0/4 (0%); ref 0/5 | 4/4 (100%); ref 5/5; -0/+2 | - | - |

## 变化模式（R1 vs R3 init；R1 vs R2 init；remount）

- antd R1_vs_R2: patterns={} e.g. 
- antd R1_vs_R3: patterns={"n0:+2":1} e.g. _r_0_ -> _r_2_
- antd R1:remount: patterns={"n0:+4":1,"n0:+1":4} e.g. _r_0_ -> _r_4_ ; rc-tabs-0-tab-a -> rc-tabs-1-tab-a ; rc-tabs-0-tab-b -> rc-tabs-1-tab-b
- element-plus R1_vs_R2: patterns={"n0:-6174":9} e.g. el-id-9181-9 -> el-id-3007-9 ; el-id-9181-4 -> el-id-3007-4 ; el-popper-container-9181 -> el-popper-container-3007
- element-plus R1_vs_R3: patterns={"n0:-8881,n1:+5":1,"n0:-8881,n1:+4":1,"n0:-8881":5,"n0:-8881,n1:-1":1} e.g. el-id-9181-9 -> el-id-300-14 ; el-id-9181-4 -> el-id-300-8 ; el-popper-container-9181 -> el-popper-container-300
- element-plus R1:remount: patterns={"n1:+10":8} e.g. el-id-9181-9 -> el-id-9181-19 ; el-id-9181-4 -> el-id-9181-14 ; el-id-9181-1 -> el-id-9181-11
- headless R1_vs_R2: patterns={} e.g. 
- headless R1_vs_R3: patterns={"n0:+6":6} e.g. headlessui-listbox-button-_r_2_ -> headlessui-listbox-button-_r_8_ ; headlessui-menu-button-_r_8_ -> headlessui-menu-button-_r_e_ ; headlessui-tabs-tab-_r_c_ -> headlessui-tabs-tab-_r_i_
- headless R1:remount: patterns={"n0:+20":6} e.g. headlessui-listbox-button-_r_2_ -> headlessui-listbox-button-_r_m_ ; headlessui-menu-button-_r_8_ -> headlessui-menu-button-_r_s_ ; headlessui-tabs-tab-_r_c_ -> headlessui-tabs-tab-_r_10_
- mui R1_vs_R2: patterns={} e.g. 
- mui R1_vs_R3: patterns={"n0:+3":3} e.g. _r_0_-label -> _r_3_-label ; _r_0_ -> _r_3_ ; _r_2_ -> _r_5_
- mui R1:remount: patterns={"n0:+4":3} e.g. _r_0_-label -> _r_4_-label ; _r_0_ -> _r_4_ ; _r_2_ -> _r_6_
- radix R1_vs_R2: patterns={} e.g. 
- radix R1_vs_R3: patterns={"n0:+1":5} e.g. radix-_r_1_ -> radix-_r_2_ ; radix-_r_3_-trigger-a -> radix-_r_4_-trigger-a ; radix-_r_3_-trigger-b -> radix-_r_4_-trigger-b
- radix R1:remount: patterns={"n0:+8":5} e.g. radix-_r_1_ -> radix-_r_9_ ; radix-_r_3_-trigger-a -> radix-_r_b_-trigger-a ; radix-_r_3_-trigger-b -> radix-_r_b_-trigger-b
- useid R1_vs_R2: patterns={} e.g. 
- useid R1_vs_R3: patterns={"n0:+2":4} e.g. _r_0_ -> _r_2_ ; _r_2_-tab-0 -> _r_4_-tab-0 ; _r_2_-tab-1 -> _r_4_-tab-1
- useid R1:remount: patterns={"n0:+3":4} e.g. _r_0_ -> _r_3_ ; _r_2_-tab-0 -> _r_5_-tab-0 ; _r_2_-tab-1 -> _r_5_-tab-1
