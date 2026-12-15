#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
富安娜货盘导入的快捷入口（等价于：
    python scripts/import_excel.py --config scripts/configs/fulanna.json
）
用法：
    $PY scripts/import_fulanna.py [xlsx路径]
字段口径：price=原销售价（划线），dealPrice=团购价；类目/列名映射在 scripts/configs/fulanna.json。
"""
import os, subprocess, sys

here = os.path.dirname(os.path.abspath(__file__))
cmd = [sys.executable, os.path.join(here, "import_excel.py"), "--config", os.path.join(here, "configs", "fulanna.json")]
if len(sys.argv) > 1:
    cmd += ["--xlsx", sys.argv[1]]
sys.exit(subprocess.call(cmd))
