| 数字（numbers.json 键） | 报告位置 | 报告中的值 | 复算值 | 结果 | 复算方法（独立代码，不调用 tables.py） |
|---|---|---|---|---|---|
| snap_r1_r2_ref_same_inter_ALL_frac | 4.5 | 7,534/7,778 | 7,534/7,778 | 一致 | analysis.json stability.r1_r2.ai_refs：Σ round(interactive_same_ref_ratio × interactive_matched) / Σ interactive_matched，108 站 |
| snap_r1_r2_aria_diff_ADMIN_pos | 4.5 | 5/10 | 5/10 | 一致 | analysis.json stability.r1_r2.aria_diff.edits > 0 的 ADMIN 站 / 有 aria 快照的 ADMIN 站 |
| clst_bootstrap_n | 3.1 | 15 | 15 | 一致 | site_metrics.csv：tech_framework/meta_framework/styling/ui 含 bootstrap 且 pg_cls_tokens_inst > 0 的站数 |
| st12_pgi_aria_elem_pos | 4.1 | 13/99 | 13/99 | 一致 | site_metrics.csv 列 st12_pgi_aria_elem_change_rate：>0 的站 / 非空的站（不经 analysis.json） |
| cls_pg_inst_semantic_pool_noprism | 3.1、8.14 | 18.6% | 18.6% | 一致 | analysis.json runs.run1.page.cls：(Σ semantic_inst 36,133 + Σ subrules["library:prism"] 10,518) / Σ tokens_inst 251,328 |
| loc_pg_only_class_or_path_ALL_frac | 速览 9、6.1 | 1,841/8,361 | 1,841/8,361 | 一致 | _extract/locators_run1.csv（extract.mjs 输出）scope=pg：Σ only_class_or_path / Σ visible |
| capture_first | 1.1 | 2026-12-11T03:35:34.971Z | 2026-12-11T03:35:34.971Z | 一致 | raw/<站>/status.json 的 started_at 最小值（108 站） |
| idrule_random_family_n | 3.2 | 3 | 3 | 一致 | site_metrics.csv 列 pg_id_auto_rules 中 random-family=<n> 求和 |
| n_rejected_total | 1.2 | 90 | 90 | 一致 | data/candidates/*.order.csv 中 eligible=no 的行数（全部 order 文件） |
| cls_pg_inst_semantic_pool_ADMIN | 1.7 | 7.9% | 7.9% | 一致 | analysis.json runs.run1.page.cls（ADMIN 10 站）：Σ semantic_inst 1,591 / Σ tokens_inst 20,219 |

抽样：`random.Random("20261211|selfcheck").sample(...)`，从模板中 347 个数字型引用里抽 10 个（2026-12-11 抽定，固定在 scripts/report/selfcheck.py）。结果：10/10 一致。
