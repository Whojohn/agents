| 轮次 | 文件 | 分类器类别 | 核查样本 | 核查标签与分类器一致 | 一致率（≈该类精确率） | 排除核查员 low 置信度后 | 核查标签分布 |
|---|---|---|---|---|---|---|---|
| r1 | results/classifier_audit.csv | hash | 50 | 50 | 100% | 49/49（100%） | hash 50 |
| r1 | results/classifier_audit.csv | library | 50 | 48 | 96% | 38/40（95%） | library 48；atomic 2 |
| r1 | results/classifier_audit.csv | atomic | 50 | 48 | 96% | 48/49（98%） | atomic 48；hash 1；library 1 |
| r1 | results/classifier_audit.csv | semantic | 50 | 28 | 56% | 22/32（68.8%） | semantic 28；library 16；atomic 3；hash 3 |
| r1 | results/classifier_audit.csv | 合计 | 200 | 174 | 87% | 157/170（92.4%） |  |
| r2 | results/classifier_audit_r2.csv | hash | 50 | 50 | 100% | 50/50（100%） | hash 50 |
| r2 | results/classifier_audit_r2.csv | library | 50 | 49 | 98% | 46/46（100%） | library 49；semantic 1 |
| r2 | results/classifier_audit_r2.csv | atomic | 50 | 50 | 100% | 50/50（100%） | atomic 50 |
| r2 | results/classifier_audit_r2.csv | semantic | 50 | 35 | 70% | 29/35（82.9%） | semantic 35；library 7；atomic 6；ambiguous 1；hash 1 |
| r2 | results/classifier_audit_r2.csv | 合计 | 200 | 184 | 92% | 175/181（96.7%） |  |

按分类器类别分层抽样（每类 50 个 (站点, token)），所以一致率是该类的精确率，不是召回率；样本按不同的 (站点, token) 抽，没有按出现次数加权。核查员是独立的 AI agent，不是人类。
