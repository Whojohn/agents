| 轮次 | 数字（numbers.json 键） | 报告位置 | 报告中的值 | 复算值 | 结果 | 复算方法（独立代码，不调用 tables.py） |
|---|---|---|---|---|---|---|
| 第 1 轮 | snap_r1_r2_ref_same_inter_ALL_frac | 4.5 | 7,534/7,778 | 7,534/7,778 | 一致 | analysis.json stability.r1_r2.ai_refs：Σ round(interactive_same_ref_ratio × interactive_matched) / Σ interactive_matched，108 站 |
| 第 1 轮 | snap_r1_r2_aria_diff_ADMIN_pos | 4.5 | 5/10 | 5/10 | 一致 | analysis.json stability.r1_r2.aria_diff.edits > 0 的 ADMIN 站 / 有 aria 快照的 ADMIN 站 |
| 第 1 轮 | clst_bootstrap_n | 3.1 | 15 | 15 | 一致 | site_metrics.csv：tech_framework/meta_framework/styling/ui 含 bootstrap 且 pg_cls_tokens_inst > 0 的站数 |
| 第 1 轮 | st12_pgi_aria_elem_pos | 4.1 | 13/99 | 13/99 | 一致 | site_metrics.csv 列 st12_pgi_aria_elem_change_rate：>0 的站 / 非空的站（不经 analysis.json） |
| 第 1 轮 | cls_pg_inst_semantic_pool_noprism | 3.1、8.14 | 18.6% | 18.6% | 一致 | analysis.json runs.run1.page.cls：(Σ semantic_inst 36,133 + Σ subrules["library:prism"] 10,518) / Σ tokens_inst 251,328 |
| 第 1 轮 | loc_pg_only_class_or_path_ALL_frac | 速览 9、6.1 | 1,841/8,361 | 1,841/8,361 | 一致 | _extract/locators_run1.csv（extract.mjs 输出）scope=pg：Σ only_class_or_path / Σ visible |
| 第 1 轮 | capture_first | 1.1 | 2026-12-11T03:35:34.971Z | 2026-12-11T03:35:34.971Z | 一致 | raw/<站>/status.json 的 started_at 最小值（108 站） |
| 第 1 轮 | idrule_random_family_n | 3.2 | 3 | 3 | 一致 | site_metrics.csv 列 pg_id_auto_rules 中 random-family=<n> 求和 |
| 第 1 轮 | n_rejected_total | 1.2 | 90 | 90 | 一致 | data/candidates/*.order.csv 中 eligible=no 的行数（全部 order 文件） |
| 第 1 轮 | cls_pg_inst_semantic_pool_ADMIN | 1.7 | 7.9% | 7.9% | 一致 | analysis.json runs.run1.page.cls（ADMIN 10 站）：Σ semantic_inst 1,591 / Σ tokens_inst 20,219 |
| 第 2 轮 | loc_pg_named_pua_ADMIN_pool | 6.2 | 6.3% | 6.3% | 一致 | raw/<ADMIN 站>/run1 dom.json.gz（it 且 v 的元素）+ ax.json.gz（inter→nodes 对应）：名称含 U+E000–U+F8FF 的 44 / 有非空名称的 700 |
| 第 2 轮 | sv_st12_pgi_path_ALL_frac | 7（表、第 5 项） | 8,163/8,210 | 8,163/8,210 | 一致 | Python 重写：run1↔run2 可见交互元素按 tag\|文字前 60\|href 对齐，结构路径 = 每级「标签:在父元素子元素中的序号」；run2 中该路径唯一且就是对齐元素的 / 对齐上的（run1 唯一 8,361） |
| 第 2 轮 | n_run3_ok_C | 1.3 | 14 | 14 | 一致 | raw/<C 组站>/status.json 的 run3_status == ok 计数 |
| 第 2 轮 | st12_pgi_class_semantic_token_frac | 4.1 | 0/4,048 | 0/4,048 | 一致 | analysis.json stability.r1_r2.page_inter：Σ round(class_semantic_token_change_rate × class_semantic_token_pairs) / Σ class_semantic_token_pairs（不经 site_metrics.csv） |
| 第 2 轮 | align12_pgi_ADM-ant-design-pro | 1.5 | 73/91 | 73/91 | 一致 | Python 重写对齐：raw/ADM-ant-design-pro/run{1,2} 可见交互元素按 tag\|文字前 60\|href（重复的按文档顺序编号）对齐上的 / run1 可见交互元素 |
| 第 2 轮 | id_auto_medpool_A | 3.2 | 0%（12.3%） | 0%（12.3%） | 一致 | analysis.json runs.run1.page.id（A 组）：auto / elements_with_id 在有 id 的 33 站上取中位数（Σ auto 121 / Σ elements_with_id 983） |
| 第 2 轮 | fam_st12_pgi_aria_idref_sites | 速览 5 | 11/47 | 11/47 | 一致 | Python 重写：对齐上的可见交互元素对中，任一边带 aria-labelledby/describedby/controls/owns/activedescendant/details/errormessage/flowto 的站为分母，其中有值不同或只在一边出现的站为分子 |
| 第 2 轮 | sv_st12_pgi_text_ALL_lbfrac | 7 第 3 项 | 4,741/4,861 | 4,741/4,861 | 一致 | Python 重写：可见交互元素中文字唯一的定位器，run2 中仍唯一且就是对齐元素的 / run1 唯一的（可比较 4,741） |
| 第 2 轮 | loc_pg_only_class_or_path_ADMIN_frac | 6.2 | 121/800 | 121/800 | 一致 | Python 重写（ADMIN 10 站 run1）：可见交互元素中 role+name / testid / 非自动 id / 文字 / href 都不唯一的个数；id 按 README R5 规则的 Python 重写判自动（不含站点级 random-family）。对照：id 全算非自动 120，全算自动 127 |
| 第 2 轮 | pool_min | 1.2 | 7 | 7 | 一致 | data/candidates/*.order.csv 每个文件的行数取最小（goober.order.csv，共 33 个技术） |

抽样（键固定写在 scripts/report/selfcheck.py）：第 1 轮：`random.Random("20261211|selfcheck").sample(...)`，从模板当时的 347 个数字型引用里抽 10 个，10/10 一致；第 2 轮：`random.Random("20261211|selfcheck-r2").sample(...)`，从模板当时的 523 个数字型引用里抽 10 个，10/10 一致。合计 20/20 一致。
