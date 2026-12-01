"""Validateur et micro-simulateur AST sécurisé pour DIDACTIC LAB (Style 3).

Ce module analyse exclusivement l'arbre syntaxique abstrait (`ast.parse`) sans jamais
appeler `eval()` ni `exec()`. Il simule de manière déterministe un sous-ensemble contrôlé
de Python (variables entières, opérations arithmétiques, boucles `for`/`while` bornées,
conditions `if/else`, `range()`, `sum()`, `print()`) avec plafond d'opérations strict.
"""
import ast
import re
from typing import Any, Dict, List, Optional, Tuple

EXPECTED_OUTPUT = [2, 4, 6, 8, 10]
MAX_EXECUTION_STEPS = 1200

FORBIDDEN_NAMES = {
    "eval",
    "exec",
    "compile",
    "open",
    "__import__",
    "globals",
    "locals",
    "vars",
    "dir",
    "getattr",
    "setattr",
    "delattr",
    "breakpoint",
}


class SandboxRuntimeError(Exception):
    """Erreur pédagogique contrôlée pendant la simulation AST."""

    def __init__(self, code_type: str, message: str, line: int = 1):
        super().__init__(message)
        self.code_type = code_type
        self.message = message
        self.line = line


def _safe_eval_int_expr(node: ast.AST, env: Dict[str, Any]) -> Optional[int]:
    """Évalue une expression arithmétique entière simple sans exécution dynamique."""
    if isinstance(node, ast.Constant) and isinstance(node.value, int) and not isinstance(node.value, bool):
        return int(node.value)
    if isinstance(node, ast.Name):
        val = env.get(node.id)
        if isinstance(val, int) and not isinstance(val, bool):
            return val
        return None
    if isinstance(node, ast.UnaryOp):
        val = _safe_eval_int_expr(node.operand, env)
        if val is None:
            return None
        if isinstance(node.op, ast.USub):
            return -val
        if isinstance(node.op, ast.UAdd):
            return +val
        return None
    if isinstance(node, ast.BinOp):
        left = _safe_eval_int_expr(node.left, env)
        right = _safe_eval_int_expr(node.right, env)
        if left is None or right is None:
            return None
        if isinstance(node.op, ast.Add):
            return left + right
        if isinstance(node.op, ast.Sub):
            return left - right
        if isinstance(node.op, ast.Mult):
            return left * right
        if isinstance(node.op, ast.FloorDiv) and right != 0:
            return left // right
        if isinstance(node.op, ast.Mod) and right != 0:
            return left % right
        if isinstance(node.op, ast.Pow) and 0 <= right <= 12:
            return int(left ** right)
    return None


def _safe_eval_expr(node: ast.AST, env: Dict[str, Any], step_budget: List[int]) -> Any:
    """Évalue de manière contrôlée une expression Python pédagogique."""
    step_budget[0] += 1
    if step_budget[0] > MAX_EXECUTION_STEPS:
        raise SandboxRuntimeError(
            "LoopLimit",
            "Le programme dépasse la limite d'itérations autorisée (vérifiez la condition d'arrêt).",
            getattr(node, "lineno", 1),
        )

    if isinstance(node, ast.Constant):
        return node.value

    if isinstance(node, ast.Name):
        if node.id in FORBIDDEN_NAMES:
            raise SandboxRuntimeError(
                "ForbiddenName",
                f"L'identifiant « {node.id} » n'est pas autorisé dans ce laboratoire.",
                getattr(node, "lineno", 1),
            )
        if node.id not in env:
            raise SandboxRuntimeError(
                "NameError",
                f"La variable « {node.id} » est utilisée avant d'avoir reçu une valeur initiale (ex. : {node.id} = 0).",
                getattr(node, "lineno", 1),
            )
        return env[node.id]

    if isinstance(node, ast.JoinedStr):
        parts: List[str] = []
        for v in node.values:
            if isinstance(v, ast.Constant):
                parts.append(str(v.value))
            elif isinstance(v, ast.FormattedValue):
                parts.append(str(_safe_eval_expr(v.value, env, step_budget)))
        return "".join(parts)

    if isinstance(node, ast.UnaryOp):
        val = _safe_eval_expr(node.operand, env, step_budget)
        if isinstance(node.op, ast.Not):
            return not bool(val)
        if isinstance(val, (int, float)) and not isinstance(val, bool):
            if isinstance(node.op, ast.USub):
                return -val
            if isinstance(node.op, ast.UAdd):
                return +val
        raise SandboxRuntimeError("TypeError", "Opération unaire invalide.", getattr(node, "lineno", 1))

    if isinstance(node, ast.BinOp):
        left = _safe_eval_expr(node.left, env, step_budget)
        right = _safe_eval_expr(node.right, env, step_budget)
        if isinstance(node.op, ast.Add):
            if isinstance(left, str) or isinstance(right, str):
                if isinstance(left, str) and isinstance(right, str):
                    return left + right
                raise SandboxRuntimeError(
                    "TypeError",
                    "Impossible d'additionner directement du texte et un nombre avec + (utilisez str(...) ou une virgule dans print).",
                    getattr(node, "lineno", 1),
                )
            return left + right
        if isinstance(node.op, ast.Sub):
            return left - right
        if isinstance(node.op, ast.Mult):
            return left * right
        if isinstance(node.op, ast.Div):
            if right == 0:
                raise SandboxRuntimeError("ZeroDivision", "Division par zéro impossible.", getattr(node, "lineno", 1))
            return left / right
        if isinstance(node.op, ast.FloorDiv):
            if right == 0:
                raise SandboxRuntimeError("ZeroDivision", "Division entière par zéro impossible.", getattr(node, "lineno", 1))
            return left // right
        if isinstance(node.op, ast.Mod):
            if right == 0:
                raise SandboxRuntimeError("ZeroDivision", "Modulo par zéro impossible.", getattr(node, "lineno", 1))
            return left % right
        if isinstance(node.op, ast.Pow):
            if isinstance(right, (int, float)) and abs(right) <= 20:
                return left ** right
            raise SandboxRuntimeError("ValueError", "Exposant trop grand dans cet environnement.", getattr(node, "lineno", 1))
        raise SandboxRuntimeError("UnsupportedOp", "Opérateur non supporté.", getattr(node, "lineno", 1))

    if isinstance(node, ast.BoolOp):
        vals = [_safe_eval_expr(v, env, step_budget) for v in node.values]
        if isinstance(node.op, ast.And):
            return all(bool(v) for v in vals)
        if isinstance(node.op, ast.Or):
            return any(bool(v) for v in vals)

    if isinstance(node, ast.Compare):
        left = _safe_eval_expr(node.left, env, step_budget)
        for op, comp in zip(node.ops, node.comparators):
            right = _safe_eval_expr(comp, env, step_budget)
            ok = False
            if isinstance(op, ast.Eq):
                ok = left == right
            elif isinstance(op, ast.NotEq):
                ok = left != right
            elif isinstance(op, ast.Lt):
                ok = left < right
            elif isinstance(op, ast.LtE):
                ok = left <= right
            elif isinstance(op, ast.Gt):
                ok = left > right
            elif isinstance(op, ast.GtE):
                ok = left >= right
            elif isinstance(op, ast.In):
                ok = left in right
            elif isinstance(op, ast.NotIn):
                ok = left not in right
            else:
                raise SandboxRuntimeError("UnsupportedCompare", "Comparaison non supportée.", getattr(node, "lineno", 1))
            if not ok:
                return False
            left = right
        return True

    if isinstance(node, (ast.List, ast.Tuple)):
        elts = [_safe_eval_expr(e, env, step_budget) for e in node.elts]
        return elts if isinstance(node, ast.List) else tuple(elts)

    if isinstance(node, ast.GeneratorExp):
        return _eval_comprehension(node.elt, node.generators, env, step_budget)

    if isinstance(node, ast.ListComp):
        return _eval_comprehension(node.elt, node.generators, env, step_budget)

    if isinstance(node, ast.Call) and isinstance(node.func, ast.Name):
        fn = node.func.id
        if fn in FORBIDDEN_NAMES:
            raise SandboxRuntimeError(
                "ForbiddenCall",
                f"La fonction « {fn} » n'est pas autorisée dans cet environnement.",
                getattr(node, "lineno", 1),
            )
        if fn == "range":
            args = [int(_safe_eval_expr(a, env, step_budget)) for a in node.args]
            if not (1 <= len(args) <= 3):
                raise SandboxRuntimeError("TypeError", "range() accepte entre 1 et 3 paramètres entiers.", getattr(node, "lineno", 1))
            if len(args) == 3 and args[2] == 0:
                raise SandboxRuntimeError("ValueError", "Le pas de range() ne peut pas être 0.", getattr(node, "lineno", 1))
            seq = list(range(*args))
            if len(seq) > 300:
                raise SandboxRuntimeError("RangeLimit", "La séquence range() dépasse 300 éléments.", getattr(node, "lineno", 1))
            return seq
        if fn == "int":
            if not node.args:
                return 0
            val = _safe_eval_expr(node.args[0], env, step_budget)
            try:
                return int(val)
            except (TypeError, ValueError):
                raise SandboxRuntimeError("ValueError", f"Impossible de convertir « {val} » en entier.", getattr(node, "lineno", 1))
        if fn == "str":
            if not node.args:
                return ""
            return str(_safe_eval_expr(node.args[0], env, step_budget))
        if fn == "abs":
            return abs(_safe_eval_expr(node.args[0], env, step_budget))
        if fn == "pow" and len(node.args) == 2:
            base = _safe_eval_expr(node.args[0], env, step_budget)
            exp = _safe_eval_expr(node.args[1], env, step_budget)
            if isinstance(exp, (int, float)) and abs(exp) <= 20:
                return base ** exp
            raise SandboxRuntimeError("ValueError", "Exposant trop grand.", getattr(node, "lineno", 1))
        if fn == "sum" and len(node.args) == 1:
            seq = _safe_eval_expr(node.args[0], env, step_budget)
            return sum(seq)
        if fn == "len" and len(node.args) == 1:
            seq = _safe_eval_expr(node.args[0], env, step_budget)
            return len(seq)
        if fn == "min" and node.args:
            vals = [_safe_eval_expr(a, env, step_budget) for a in node.args]
            return min(vals[0] if len(vals) == 1 and isinstance(vals[0], (list, tuple)) else vals)
        if fn == "max" and node.args:
            vals = [_safe_eval_expr(a, env, step_budget) for a in node.args]
            return max(vals[0] if len(vals) == 1 and isinstance(vals[0], (list, tuple)) else vals)
        if fn == "input":
            return str(env.get("__test_n__", env.get("N", env.get("n", 5))))
        raise SandboxRuntimeError(
            "UnsupportedCall",
            f"La fonction « {fn}() » n'est pas reconnue dans ce bac à sable pédagogique.",
            getattr(node, "lineno", 1),
        )

    raise SandboxRuntimeError(
        "UnsupportedExpr",
        "Expression Python non supportée dans ce simulateur pédagogique.",
        getattr(node, "lineno", 1),
    )


def _eval_comprehension(
    elt: ast.AST,
    generators: List[ast.comprehension],
    env: Dict[str, Any],
    step_budget: List[int],
) -> List[Any]:
    if len(generators) != 1:
        raise SandboxRuntimeError("UnsupportedExpr", "Compréhension imbriquée non supportée.", 1)
    gen = generators[0]
    if not isinstance(gen.target, ast.Name):
        raise SandboxRuntimeError("UnsupportedExpr", "Utilisez une variable simple dans la compréhension.", 1)
    seq = _safe_eval_expr(gen.iter, env, step_budget)
    results: List[Any] = []
    local_env = dict(env)
    for item in seq:
        step_budget[0] += 1
        if step_budget[0] > MAX_EXECUTION_STEPS:
            raise SandboxRuntimeError("LoopLimit", "Trop d'itérations.", 1)
        local_env[gen.target.id] = item
        if all(bool(_safe_eval_expr(cond, local_env, step_budget)) for cond in gen.ifs):
            results.append(_safe_eval_expr(elt, local_env, step_budget))
    return results


def _safe_eval_condition(node: ast.AST, env: Dict[str, int]) -> Optional[bool]:
    """Évalue une condition de comparaison entière simple (ex: i % 2 == 0)."""
    if isinstance(node, ast.Compare) and len(node.ops) == 1 and len(node.comparators) == 1:
        left = _safe_eval_int_expr(node.left, env)
        right = _safe_eval_int_expr(node.comparators[0], env)
        if left is None or right is None:
            return None
        op = node.ops[0]
        if isinstance(op, ast.Eq):
            return left == right
        if isinstance(op, ast.NotEq):
            return left != right
        if isinstance(op, ast.Lt):
            return left < right
        if isinstance(op, ast.LtE):
            return left <= right
        if isinstance(op, ast.Gt):
            return left > right
        if isinstance(op, ast.GtE):
            return left >= right
    return None


def _extract_range_values(iter_node: ast.AST) -> Tuple[Optional[List[int]], Optional[Tuple[int, ...]], str]:
    """Extrait les valeurs générées par `range(...)` ou une séquence littérale."""
    if isinstance(iter_node, ast.Call) and isinstance(iter_node.func, ast.Name) and iter_node.func.id == "range":
        args: List[int] = []
        for arg in iter_node.args:
            val = _safe_eval_int_expr(arg, {})
            if val is None:
                return None, None, "range_non_constant"
            args.append(val)
        if not (1 <= len(args) <= 3):
            return None, None, "range_bad_arity"
        if len(args) == 3 and args[2] == 0:
            return None, None, "range_zero_step"
        seq = list(range(*args))
        if len(seq) > 200:
            return seq[:200], tuple(args), "range_too_large"
        return seq, tuple(args), "range"

    if isinstance(iter_node, (ast.List, ast.Tuple)):
        vals: List[int] = []
        for elt in iter_node.elts:
            val = _safe_eval_int_expr(elt, {})
            if val is None:
                return None, None, "seq_non_int"
            vals.append(val)
        return vals, None, "sequence"

    return None, None, "unknown_iter"


def _run_controlled_ast_program(
    code: str,
    injected_n: Optional[int] = None,
    override_top_n: bool = False,
) -> Dict[str, Any]:
    """Simule de façon sûre un programme Python pédagogique via son AST."""
    if not isinstance(code, str) or not code.strip():
        return {
            "syntax_ok": False,
            "runtime_ok": False,
            "error_type": "EmptyCode",
            "error_message": "Le code est vide. Écrivez quelques lignes Python puis cliquez sur Exécuter.",
            "stdout_lines": [],
            "env": {},
            "trace": [],
            "ast_meta": {},
        }

    if len(code) > 5000:
        return {
            "syntax_ok": False,
            "runtime_ok": False,
            "error_type": "CodeTooLong",
            "error_message": "Le programme est trop volumineux pour ce laboratoire ciblé.",
            "stdout_lines": [],
            "env": {},
            "trace": [],
            "ast_meta": {},
        }

    try:
        tree = ast.parse(code)
    except IndentationError as exc:
        return {
            "syntax_ok": False,
            "runtime_ok": False,
            "error_type": "IndentationError",
            "error_message": (
                f"Erreur d'indentation à la ligne {exc.lineno or 1} : les instructions à l'intérieur "
                "d'une boucle doivent être décalées de 4 espaces vers la droite."
            ),
            "stdout_lines": [],
            "env": {},
            "trace": [],
            "ast_meta": {"error_line": exc.lineno or 1},
        }
    except SyntaxError as exc:
        return {
            "syntax_ok": False,
            "runtime_ok": False,
            "error_type": "SyntaxError",
            "error_message": (
                f"Erreur de syntaxe à la ligne {exc.lineno or 1} : vérifiez les deux-points (:), "
                "les parenthèses, les guillemets ou les noms de mots-clés."
            ),
            "stdout_lines": [],
            "env": {},
            "trace": [],
            "ast_meta": {"error_line": exc.lineno or 1},
        }

    # Vérification de sécurité AST
    for node in ast.walk(tree):
        if isinstance(node, (ast.Import, ast.ImportFrom)):
            return {
                "syntax_ok": True,
                "runtime_ok": False,
                "error_type": "ForbiddenImport",
                "error_message": "Les imports externes ne sont pas nécessaires ni autorisés ici. Utilisez uniquement les outils Python de base (for, range, print).",
                "stdout_lines": [],
                "env": {},
                "trace": [],
                "ast_meta": {},
            }
        if isinstance(node, ast.Name) and node.id in FORBIDDEN_NAMES:
            return {
                "syntax_ok": True,
                "runtime_ok": False,
                "error_type": "ForbiddenName",
                "error_message": f"L'identifiant « {node.id} » n'est pas autorisé dans cet environnement pédagogique.",
                "stdout_lines": [],
                "env": {},
                "trace": [],
                "ast_meta": {},
            }
        if isinstance(node, ast.Attribute) and node.attr.startswith("__"):
            return {
                "syntax_ok": True,
                "runtime_ok": False,
                "error_type": "ForbiddenAttribute",
                "error_message": "Les attributs internes Python ne sont pas autorisés.",
                "stdout_lines": [],
                "env": {},
                "trace": [],
                "ast_meta": {},
            }

    env: Dict[str, Any] = {}
    if injected_n is not None:
        env["N"] = injected_n
        env["n"] = injected_n
        env["__test_n__"] = injected_n

    stdout_lines: List[str] = []
    trace: List[Dict[str, Any]] = []
    step_budget = [0]

    # Collecte de métadonnées structurelles pour le diagnostic pédagogique
    uses_for = any(isinstance(n, ast.For) for n in ast.walk(tree))
    uses_while = any(isinstance(n, ast.While) for n in ast.walk(tree))
    uses_range = any(
        isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == "range"
        for n in ast.walk(tree)
    )
    print_in_loop = False
    overwrites_sum_in_loop = False
    range_calls: List[Tuple[int, ...]] = []

    for node in ast.walk(tree):
        if isinstance(node, ast.For):
            for stmt in node.body:
                if (
                    isinstance(stmt, ast.Expr)
                    and isinstance(stmt.value, ast.Call)
                    and isinstance(stmt.value.func, ast.Name)
                    and stmt.value.func.id == "print"
                ):
                    print_in_loop = True
                if isinstance(stmt, ast.Assign) and len(stmt.targets) == 1 and isinstance(stmt.targets[0], ast.Name):
                    target_name = stmt.targets[0].id
                    # Détecter si target_name = ... ne réutilise pas target_name (écrasement)
                    used_names = {sub.id for sub in ast.walk(stmt.value) if isinstance(sub, ast.Name)}
                    if target_name not in used_names and target_name not in ("carre", "square", "c", "val"):
                        overwrites_sum_in_loop = True

    def exec_stmts(stmts: List[ast.stmt], inside_loop: bool = False) -> None:
        for idx_stmt, stmt in enumerate(stmts):
            step_budget[0] += 1
            if step_budget[0] > MAX_EXECUTION_STEPS:
                raise SandboxRuntimeError(
                    "LoopLimit",
                    "Trop d'opérations exécutées : vérifiez que votre boucle se termine correctement.",
                    getattr(stmt, "lineno", 1),
                )

            if isinstance(stmt, ast.Pass):
                continue

            if isinstance(stmt, ast.Assign):
                if len(stmt.targets) != 1 or not isinstance(stmt.targets[0], ast.Name):
                    raise SandboxRuntimeError(
                        "UnsupportedAssign",
                        "Utilisez une affectation simple, par exemple : somme = 0.",
                        getattr(stmt, "lineno", 1),
                    )
                var_name = stmt.targets[0].id
                # Lors d'un test multi-valeurs, remplacer une affectation littérale N = ... / n = ... au niveau principal
                if (
                    override_top_n
                    and not inside_loop
                    and injected_n is not None
                    and var_name in ("N", "n")
                    and isinstance(stmt.value, ast.Constant)
                    and isinstance(stmt.value.value, int)
                ):
                    env[var_name] = injected_n
                else:
                    env[var_name] = _safe_eval_expr(stmt.value, env, step_budget)
                continue

            if isinstance(stmt, ast.AugAssign):
                if not isinstance(stmt.target, ast.Name):
                    raise SandboxRuntimeError("UnsupportedAssign", "Variable invalide pour l'opérateur composé.", getattr(stmt, "lineno", 1))
                var_name = stmt.target.id
                if var_name not in env:
                    raise SandboxRuntimeError(
                        "NameError",
                        f"La variable « {var_name} » doit être initialisée avant la boucle (ex. : {var_name} = 0).",
                        getattr(stmt, "lineno", 1),
                    )
                cur = env[var_name]
                rhs = _safe_eval_expr(stmt.value, env, step_budget)
                if isinstance(stmt.op, ast.Add):
                    env[var_name] = cur + rhs
                elif isinstance(stmt.op, ast.Sub):
                    env[var_name] = cur - rhs
                elif isinstance(stmt.op, ast.Mult):
                    env[var_name] = cur * rhs
                elif isinstance(stmt.op, ast.FloorDiv) and rhs != 0:
                    env[var_name] = cur // rhs
                else:
                    raise SandboxRuntimeError("UnsupportedOp", "Opération composée non supportée.", getattr(stmt, "lineno", 1))
                continue

            if isinstance(stmt, ast.Expr):
                if isinstance(stmt.value, ast.Call) and isinstance(stmt.value.func, ast.Name) and stmt.value.func.id == "print":
                    rendered = [str(_safe_eval_expr(arg, env, step_budget)) for arg in stmt.value.args]
                    stdout_lines.append(" ".join(rendered))
                else:
                    _safe_eval_expr(stmt.value, env, step_budget)
                continue

            if isinstance(stmt, ast.If):
                cond = bool(_safe_eval_expr(stmt.test, env, step_budget))
                if cond:
                    exec_stmts(stmt.body, inside_loop=inside_loop)
                elif stmt.orelse:
                    exec_stmts(stmt.orelse, inside_loop=inside_loop)
                continue

            if isinstance(stmt, ast.For):
                if not isinstance(stmt.target, ast.Name):
                    raise SandboxRuntimeError("UnsupportedFor", "Utilisez une variable simple après for (ex. : for i in range(...):).", getattr(stmt, "lineno", 1))
                loop_var = stmt.target.id
                seq = _safe_eval_expr(stmt.iter, env, step_budget)
                if not isinstance(seq, (list, tuple)):
                    raise SandboxRuntimeError("TypeError", "L'élément après « in » doit être une séquence (comme range(...)).", getattr(stmt, "lineno", 1))
                if (
                    isinstance(stmt.iter, ast.Call)
                    and isinstance(stmt.iter.func, ast.Name)
                    and stmt.iter.func.id == "range"
                ):
                    try:
                        range_args = tuple(int(_safe_eval_expr(a, env, [0])) for a in stmt.iter.args)
                        range_calls.append(range_args)
                    except SandboxRuntimeError:
                        pass

                for iter_idx, item in enumerate(seq, start=1):
                    env[loop_var] = item
                    exec_stmts(stmt.body, inside_loop=True)
                    # Enregistrer la trace de boucle principale pour la visualisation
                    if not inside_loop and isinstance(item, int):
                        acc_val = None
                        for candidate in ("somme", "total", "resultat", "res", "s", "acc"):
                            if candidate in env and isinstance(env[candidate], (int, float)):
                                acc_val = env[candidate]
                                break
                        if acc_val is None:
                            for k, v in env.items():
                                if k not in ("N", "n", "__test_n__", loop_var) and isinstance(v, (int, float)):
                                    acc_val = v
                                    break
                        trace.append({
                            "iteration": iter_idx,
                            "i": item,
                            "square": item * item,
                            "sum": acc_val,
                        })
                continue

            if isinstance(stmt, ast.While):
                while bool(_safe_eval_expr(stmt.test, env, step_budget)):
                    exec_stmts(stmt.body, inside_loop=True)
                continue

            raise SandboxRuntimeError(
                "UnsupportedStmt",
                "Instruction Python non supportée dans ce bac à sable.",
                getattr(stmt, "lineno", 1),
            )

    try:
        exec_stmts(tree.body, inside_loop=False)
    except SandboxRuntimeError as err:
        return {
            "syntax_ok": True,
            "runtime_ok": False,
            "error_type": err.code_type,
            "error_message": err.message,
            "stdout_lines": stdout_lines,
            "env": {k: v for k, v in env.items() if k != "__test_n__"},
            "trace": trace,
            "ast_meta": {
                "uses_for": uses_for,
                "uses_while": uses_while,
                "uses_range": uses_range,
                "print_in_loop": print_in_loop,
                "overwrites_sum_in_loop": overwrites_sum_in_loop,
                "range_calls": range_calls,
                "error_line": err.line,
            },
        }

    return {
        "syntax_ok": True,
        "runtime_ok": True,
        "error_type": None,
        "error_message": None,
        "stdout_lines": stdout_lines,
        "env": {k: v for k, v in env.items() if k != "__test_n__"},
        "trace": trace,
        "ast_meta": {
            "uses_for": uses_for,
            "uses_while": uses_while,
            "uses_range": uses_range,
            "print_in_loop": print_in_loop,
            "overwrites_sum_in_loop": overwrites_sum_in_loop,
            "range_calls": range_calls,
        },
    }


def _extract_result_number(stdout_lines: List[str], env: Dict[str, Any]) -> Optional[int]:
    """Extrait le résultat final affiché (dernier nombre entier imprimé, ou accumulateur)."""
    if stdout_lines:
        last_line = stdout_lines[-1].strip()
        # Si la ligne est un entier pur ou contient « : 55 » / « est 55 »
        nums = re.findall(r"-?\d+", last_line)
        if nums:
            return int(nums[-1])
    for candidate in ("somme", "total", "resultat", "res", "s", "acc"):
        if candidate in env and isinstance(env[candidate], int):
            return env[candidate]
    return None


def _diagnose_sum_squares(
    sim_5: Dict[str, Any],
    test_results: List[Dict[str, Any]],
) -> Tuple[str, str, str]:
    """Retourne (problème identifié, explication de ce que produit le code, piste de réflexion)."""
    if not sim_5["syntax_ok"]:
        return (
            sim_5["error_type"] or "Erreur de syntaxe",
            "Python n'a pas pu lire la structure complète du programme.",
            sim_5["error_message"] or "Vérifiez la syntaxe (deux-points « : » et indentation de 4 espaces).",
        )

    if not sim_5["runtime_ok"]:
        err_type = sim_5["error_type"] or "Erreur d'exécution"
        if err_type == "NameError":
            return (
                "Variable non initialisée",
                sim_5["error_message"] or "Une variable est lue avant d'avoir une valeur de départ.",
                "Avant de commencer la boucle, créez votre accumulateur avec une valeur initiale (par exemple : somme = 0).",
            )
        return (
            err_type,
            sim_5["error_message"] or "Une erreur s'est produite pendant l'exécution.",
            "Relisez la ligne indiquée et vérifiez les valeurs utilisées dans votre calcul.",
        )

    meta = sim_5["ast_meta"]
    actual_5 = _extract_result_number(sim_5["stdout_lines"], sim_5["env"])
    produced_desc = (
        f"Pour N = 5, votre programme affiche : « {sim_5['stdout_lines'][-1]} »."
        if sim_5["stdout_lines"]
        else "Votre programme ne produit aucun affichage avec print(...)."
    )

    if not sim_5["stdout_lines"]:
        return (
            "Aucun affichage final",
            produced_desc,
            "Pensez à afficher le résultat final après la boucle avec print(...).",
        )

    if meta.get("print_in_loop") and len(sim_5["stdout_lines"]) > 1:
        return (
            "Affichage répété dans la boucle",
            f"Votre programme affiche {len(sim_5['stdout_lines'])} lignes au lieu d'un seul résultat final.",
            "Vérifiez l'indentation de print(...) : pour n'afficher que la somme finale une seule fois, placez print(...) au bord gauche (hors de la boucle).",
        )

    if actual_5 == 30:
        return (
            "Borne de fin de range() exclue",
            produced_desc + " (1² + 2² + 3² + 4² = 30, il manque 5² = 25).",
            "En Python, range(1, N) s'arrête juste avant N. Comment écrire la borne de fin pour que N soit bien inclus ?",
        )

    if actual_5 == 15:
        return (
            "Carré non calculé",
            produced_desc + " (1 + 2 + 3 + 4 + 5 = 15 : vous additionnez les nombres, pas leurs carrés).",
            "Comment transformer chaque nombre i en son carré avant de l'ajouter à la somme ?",
        )

    if actual_5 == 25 or meta.get("overwrites_sum_in_loop"):
        return (
            "Résultat précédent écrasé",
            produced_desc + " (seule la dernière valeur ou le dernier carré est conservé).",
            "Au lieu de remplacer la variable à chaque tour, vous devez lui ajouter le nouveau carré (somme = somme + ...).",
        )

    if actual_5 == 54:
        return (
            "Départ de la séquence incomplet",
            produced_desc + " (il manque 1² = 1).",
            "Vérifiez la valeur de départ de votre boucle : commence-t-elle bien à 1 ?",
        )

    failed_edge = [t for t in test_results if not t["passed"] and t["n"] <= 0]
    if failed_edge and all(t["passed"] for t in test_results if t["n"] > 0):
        return (
            "Cas limite N ≤ 0 non géré",
            "Votre boucle fonctionne parfaitement pour N ≥ 1, mais reste fragile pour N ≤ 0.",
            "Ajoutez une vérification simple (ex. : if N < 1:) si l'entrée est nulle ou négative.",
        )

    return (
        "Résultat différent de l'attendu",
        produced_desc + " La valeur attendue pour N = 5 est 55.",
        "Comparez tour par tour ce que contient votre variable de boucle et votre variable somme.",
    )


def validate_sum_squares_code(
    code: str,
    test_n: Optional[int] = None,
    run_suite: bool = True,
) -> Dict[str, Any]:
    """Évalue la mission principale : somme des carrés de 1 à N."""
    single_n = 5 if test_n is None else test_n
    single_sim = _run_controlled_ast_program(code, injected_n=single_n, override_top_n=(test_n is not None))

    test_cases = [
        {"n": 1, "expected": 1, "label": "N = 1 (cas minimal)"},
        {"n": 2, "expected": 5, "label": "N = 2 (1² + 2²)"},
        {"n": 3, "expected": 14, "label": "N = 3 (1² + 2² + 3²)"},
        {"n": 5, "expected": 55, "label": "N = 5 (référence mission)"},
        {"n": 0, "expected": 0, "label": "N = 0 (cas limite nul)"},
        {"n": -3, "expected": 0, "label": "N = -3 (entrée négative)"},
    ]

    test_results: List[Dict[str, Any]] = []
    if run_suite:
        for tc in test_cases:
            sim = _run_controlled_ast_program(code, injected_n=tc["n"], override_top_n=True)
            extracted = _extract_result_number(sim["stdout_lines"], sim["env"])
            if tc["n"] <= 0:
                # Pour les cas limites / invalides, on accepte somme = 0 ou message explicite d'erreur gérée
                msg_text = " ".join(sim["stdout_lines"]).lower()
                handled_gracefully = (
                    sim["runtime_ok"]
                    and (
                        extracted == 0
                        or any(w in msg_text for w in ("invalide", "positif", "erreur", "supérieur", "superieur", "impossible", "0"))
                    )
                )
                passed = handled_gracefully
            else:
                passed = sim["runtime_ok"] and extracted == tc["expected"] and len(sim["stdout_lines"]) >= 1

            test_results.append({
                "n": tc["n"],
                "label": tc["label"],
                "expected": tc["expected"] if tc["n"] > 0 else "0 ou message d'erreur géré",
                "actual": extracted if extracted is not None else (sim["stdout_lines"][-1] if sim["stdout_lines"] else "Aucune sortie"),
                "stdout": "\n".join(sim["stdout_lines"]),
                "passed": passed,
                "error": sim["error_message"],
            })

    sim_5 = _run_controlled_ast_program(code, injected_n=5, override_top_n=True)
    passed_count = sum(1 for t in test_results if t["passed"])
    total_tests = len(test_results)
    all_passed = run_suite and passed_count == total_tests
    core_passed = run_suite and all(t["passed"] for t in test_results if t["n"] > 0)

    if all_passed:
        diagnostic = {
            "issue": "Aucun problème détecté",
            "produced": f"Tous les tests ({passed_count}/{total_tests}) réussissent, y compris les cas limites.",
            "hint": "Votre solution est complète et robuste. Explorez maintenant la visualisation des itérations et le défi secondaire !",
        }
        score = 100
    elif core_passed:
        issue, produced, hint = _diagnose_sum_squares(sim_5, test_results)
        diagnostic = {"issue": issue, "produced": produced, "hint": hint}
        score = 85
    else:
        issue, produced, hint = _diagnose_sum_squares(sim_5 if run_suite else single_sim, test_results)
        diagnostic = {"issue": issue, "produced": produced, "hint": hint}
        score = round((passed_count / max(1, total_tests)) * 75) if run_suite else 0

    return {
        "mode": "sum_squares",
        "valid": all_passed or core_passed,
        "all_tests_passed": all_passed,
        "syntax_ok": single_sim["syntax_ok"],
        "runtime_ok": single_sim["runtime_ok"],
        "uses_for_loop": bool(single_sim["ast_meta"].get("uses_for")),
        "uses_range": bool(single_sim["ast_meta"].get("uses_range")),
        "stdout_lines": single_sim["stdout_lines"],
        "error_type": single_sim["error_type"],
        "error_message": single_sim["error_message"],
        "test_n": single_n,
        "actual_result": _extract_result_number(single_sim["stdout_lines"], single_sim["env"]),
        "test_results": test_results,
        "passed_count": passed_count,
        "total_tests": total_tests,
        "trace": sim_5["trace"] if sim_5["trace"] else single_sim["trace"],
        "diagnostic": diagnostic,
        "score": score,
        "feedback": (
            f"Mission réussie ! Tous vos cas nominaux passent ({passed_count}/{total_tests} tests)."
            if (all_passed or core_passed)
            else diagnostic["hint"]
        ),
    }


def validate_sum_even_code(
    code: str,
    test_n: Optional[int] = None,
    run_suite: bool = True,
) -> Dict[str, Any]:
    """Évalue le défi secondaire : somme des nombres pairs compris entre 1 et N."""
    single_n = 10 if test_n is None else test_n
    single_sim = _run_controlled_ast_program(code, injected_n=single_n, override_top_n=(test_n is not None))

    test_cases = [
        {"n": 1, "expected": 0, "label": "N = 1 (aucun pair)"},
        {"n": 4, "expected": 6, "label": "N = 4 (2 + 4)"},
        {"n": 6, "expected": 12, "label": "N = 6 (2 + 4 + 6)"},
        {"n": 10, "expected": 30, "label": "N = 10 (2 + 4 + 6 + 8 + 10)"},
    ]

    test_results: List[Dict[str, Any]] = []
    if run_suite:
        for tc in test_cases:
            sim = _run_controlled_ast_program(code, injected_n=tc["n"], override_top_n=True)
            extracted = _extract_result_number(sim["stdout_lines"], sim["env"])
            passed = sim["runtime_ok"] and extracted == tc["expected"] and len(sim["stdout_lines"]) >= 1
            test_results.append({
                "n": tc["n"],
                "label": tc["label"],
                "expected": tc["expected"],
                "actual": extracted if extracted is not None else "Aucune sortie",
                "stdout": "\n".join(sim["stdout_lines"]),
                "passed": passed,
                "error": sim["error_message"],
            })

    passed_count = sum(1 for t in test_results if t["passed"])
    total_tests = len(test_results)
    all_passed = run_suite and passed_count == total_tests

    return {
        "mode": "sum_even",
        "valid": all_passed,
        "all_tests_passed": all_passed,
        "syntax_ok": single_sim["syntax_ok"],
        "runtime_ok": single_sim["runtime_ok"],
        "uses_for_loop": bool(single_sim["ast_meta"].get("uses_for")),
        "uses_range": bool(single_sim["ast_meta"].get("uses_range")),
        "stdout_lines": single_sim["stdout_lines"],
        "error_type": single_sim["error_type"],
        "error_message": single_sim["error_message"],
        "test_n": single_n,
        "actual_result": _extract_result_number(single_sim["stdout_lines"], single_sim["env"]),
        "test_results": test_results,
        "passed_count": passed_count,
        "total_tests": total_tests,
        "feedback": (
            "Défi secondaire maîtrisé ! Vous avez transféré avec succès la boucle for à la somme des nombres pairs."
            if all_passed
            else (
                single_sim["error_message"]
                or "Vérifiez que vous parcourez uniquement les nombres pairs de 2 jusqu'à N inclus et que vous les additionnez dans une variable initialisée à 0."
            )
        ),
    }


def validate_even_numbers_code(code: str) -> Dict[str, Any]:
    """Valide sans exécution le programme Python affichant les nombres pairs de 2 à 10."""
    if not isinstance(code, str) or not code.strip():
        return {
            "valid": False,
            "syntax_ok": False,
            "uses_for_loop": False,
            "uses_range": False,
            "predicted_output": [],
            "expected_output": EXPECTED_OUTPUT,
            "score": 0,
            "range_understanding": "Code vide.",
            "feedback": "Veuillez écrire un programme Python utilisant une boucle for avant de vérifier.",
        }

    if len(code) > 4000:
        return {
            "valid": False,
            "syntax_ok": False,
            "uses_for_loop": False,
            "uses_range": False,
            "predicted_output": [],
            "expected_output": EXPECTED_OUTPUT,
            "score": 0,
            "range_understanding": "Code trop long.",
            "feedback": "Le programme est trop volumineux pour cet exercice ciblé.",
        }

    try:
        tree = ast.parse(code)
    except SyntaxError as exc:
        return {
            "valid": False,
            "syntax_ok": False,
            "uses_for_loop": False,
            "uses_range": False,
            "predicted_output": [],
            "expected_output": EXPECTED_OUTPUT,
            "score": 0,
            "range_understanding": "Erreur de syntaxe Python.",
            "feedback": (
                f"Erreur de syntaxe à la ligne {exc.lineno or 1} : vérifiez les deux-points (:), "
                "les parenthèses et l'indentation sous la ligne for."
            ),
        }

    for node in ast.walk(tree):
        if isinstance(node, (ast.Import, ast.ImportFrom)):
            return {
                "valid": False,
                "syntax_ok": True,
                "uses_for_loop": False,
                "uses_range": False,
                "predicted_output": [],
                "expected_output": EXPECTED_OUTPUT,
                "score": 0,
                "range_understanding": "Import non autorisé.",
                "feedback": "Cet exercice n'utilise aucun module externe. Utilisez uniquement for, range() et print().",
            }
        if isinstance(node, ast.Name) and node.id in FORBIDDEN_NAMES:
            return {
                "valid": False,
                "syntax_ok": True,
                "uses_for_loop": False,
                "uses_range": False,
                "predicted_output": [],
                "expected_output": EXPECTED_OUTPUT,
                "score": 0,
                "range_understanding": "Instruction restreinte.",
                "feedback": f"L'identifiant « {node.id} » n'est pas autorisé dans cet environnement pédagogique.",
            }
        if isinstance(node, ast.Attribute) and node.attr.startswith("__"):
            return {
                "valid": False,
                "syntax_ok": True,
                "uses_for_loop": False,
                "uses_range": False,
                "predicted_output": [],
                "expected_output": EXPECTED_OUTPUT,
                "score": 0,
                "range_understanding": "Accès interdit.",
                "feedback": "Les attributs internes Python ne sont pas autorisés.",
            }

    for_nodes = [n for n in tree.body if isinstance(n, ast.For)]
    if not for_nodes:
        print_calls = [
            n for n in ast.walk(tree)
            if isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == "print"
        ]
        if print_calls:
            return {
                "valid": False,
                "syntax_ok": True,
                "uses_for_loop": False,
                "uses_range": False,
                "predicted_output": [],
                "expected_output": EXPECTED_OUTPUT,
                "score": 15,
                "range_understanding": "Aucune boucle for détectée.",
                "feedback": "Votre code contient print(), mais pas de boucle for. L'objectif est d'automatiser l'affichage avec une boucle for.",
            }
        return {
            "valid": False,
            "syntax_ok": True,
            "uses_for_loop": False,
            "uses_range": False,
            "predicted_output": [],
            "expected_output": EXPECTED_OUTPUT,
            "score": 10,
            "range_understanding": "Aucune boucle for détectée.",
            "feedback": "Votre code ne contient pas encore de boucle for au niveau principal. Commencez par : for nombre in range(...):",
        }

    for_node = for_nodes[0]
    if not isinstance(for_node.target, ast.Name):
        return {
            "valid": False,
            "syntax_ok": True,
            "uses_for_loop": True,
            "uses_range": False,
            "predicted_output": [],
            "expected_output": EXPECTED_OUTPUT,
            "score": 25,
            "range_understanding": "Variable d'itération complexe.",
            "feedback": "Utilisez une variable simple après for, par exemple : for i in range(...):",
        }

    loop_var = for_node.target.id
    seq, range_args, iter_kind = _extract_range_values(for_node.iter)

    if iter_kind == "range_zero_step":
        return {
            "valid": False,
            "syntax_ok": True,
            "uses_for_loop": True,
            "uses_range": True,
            "predicted_output": [],
            "expected_output": EXPECTED_OUTPUT,
            "score": 35,
            "range_understanding": "Le pas de range() ne peut pas être égal à 0.",
            "feedback": "Le troisième paramètre de range() (le pas) ne peut jamais valoir 0. Pour avancer de 2 en 2, utilisez un pas de 2.",
        }

    if iter_kind == "range_bad_arity":
        return {
            "valid": False,
            "syntax_ok": True,
            "uses_for_loop": True,
            "uses_range": True,
            "predicted_output": [],
            "expected_output": EXPECTED_OUTPUT,
            "score": 30,
            "range_understanding": "Nombre de paramètres invalide dans range().",
            "feedback": "range() accepte 1, 2 ou 3 paramètres entiers : range(début, fin_exclue, pas).",
        }

    if seq is None:
        return {
            "valid": False,
            "syntax_ok": True,
            "uses_for_loop": True,
            "uses_range": False,
            "predicted_output": [],
            "expected_output": EXPECTED_OUTPUT,
            "score": 30,
            "range_understanding": "Séquence itérable non reconnue.",
            "feedback": "Utilisez range(début, fin_exclue, pas) avec des nombres entiers dans votre boucle for.",
        }

    predicted_output: List[int] = []
    has_print = False
    for item in seq:
        env = {loop_var: item}
        for stmt in for_node.body:
            if isinstance(stmt, ast.Expr) and isinstance(stmt.value, ast.Call):
                call = stmt.value
                if isinstance(call.func, ast.Name) and call.func.id == "print" and len(call.args) == 1:
                    has_print = True
                    val = _safe_eval_int_expr(call.args[0], env)
                    if val is not None:
                        predicted_output.append(val)
            elif isinstance(stmt, ast.If):
                cond = _safe_eval_condition(stmt.test, env)
                if cond:
                    for sub in stmt.body:
                        if (
                            isinstance(sub, ast.Expr)
                            and isinstance(sub.value, ast.Call)
                            and isinstance(sub.value.func, ast.Name)
                            and sub.value.func.id == "print"
                            and len(sub.value.args) == 1
                        ):
                            has_print = True
                            val = _safe_eval_int_expr(sub.value.args[0], env)
                            if val is not None:
                                predicted_output.append(val)

    if not has_print:
        return {
            "valid": False,
            "syntax_ok": True,
            "uses_for_loop": True,
            "uses_range": iter_kind == "range",
            "predicted_output": [],
            "expected_output": EXPECTED_OUTPUT,
            "score": 40,
            "range_understanding": "Boucle détectée sans instruction print().",
            "feedback": f"Votre boucle for est bien structurée, mais pensez à afficher la valeur dans le corps de la boucle avec print({loop_var}).",
        }

    if iter_kind == "sequence":
        if predicted_output == EXPECTED_OUTPUT:
            return {
                "valid": False,
                "syntax_ok": True,
                "uses_for_loop": True,
                "uses_range": False,
                "predicted_output": predicted_output,
                "expected_output": EXPECTED_OUTPUT,
                "score": 70,
                "range_understanding": "Liste écrite manuellement au lieu de range().",
                "feedback": "La sortie [2, 4, 6, 8, 10] est correcte, mais vous avez listé les nombres manuellement. Essayez plutôt avec range(début, fin_exclue, pas) !",
            }
        return {
            "valid": False,
            "syntax_ok": True,
            "uses_for_loop": True,
            "uses_range": False,
            "predicted_output": predicted_output,
            "expected_output": EXPECTED_OUTPUT,
            "score": 45,
            "range_understanding": "Utilisez range() pour générer les nombres automatiquement.",
            "feedback": f"Votre programme affiche {predicted_output}, alors que la sortie attendue est {EXPECTED_OUTPUT}. Utilisez range(2, 11, 2).",
        }

    if predicted_output == EXPECTED_OUTPUT:
        range_note = "Maîtrise complète de la borne supérieure exclue et du pas de 2."
        if range_args and len(range_args) == 3 and range_args[0] == 2 and range_args[1] in (11, 12) and range_args[2] == 2:
            range_note = f"Paramètres optimaux : range({range_args[0]}, {range_args[1]}, {range_args[2]})."
        return {
            "valid": True,
            "syntax_ok": True,
            "uses_for_loop": True,
            "uses_range": True,
            "predicted_output": predicted_output,
            "expected_output": EXPECTED_OUTPUT,
            "score": 100,
            "range_understanding": range_note,
            "feedback": "Bravo ! Votre programme affiche exactement 2, 4, 6, 8, 10 grâce à une boucle for et range() maîtrisés.",
        }

    if predicted_output == [2, 4, 6, 8]:
        return {
            "valid": False,
            "syntax_ok": True,
            "uses_for_loop": True,
            "uses_range": True,
            "predicted_output": predicted_output,
            "expected_output": EXPECTED_OUTPUT,
            "score": 75,
            "range_understanding": "Borne supérieure trop petite (10 est exclu).",
            "feedback": "Presque ! Votre programme affiche 2, 4, 6, 8 mais s'arrête avant 10. Rappelez-vous que la borne de fin dans range() est exclue : il faut donc dépasser 10.",
        }

    if predicted_output == [2, 3, 4, 5, 6, 7, 8, 9, 10]:
        return {
            "valid": False,
            "syntax_ok": True,
            "uses_for_loop": True,
            "uses_range": True,
            "predicted_output": predicted_output,
            "expected_output": EXPECTED_OUTPUT,
            "score": 65,
            "range_understanding": "Le pas par défaut est 1 : il faut préciser un pas de 2.",
            "feedback": "Vous affichez tous les nombres de 2 à 10 ! Pour ne garder que les nombres pairs, ajoutez un 3e paramètre (le pas = 2) dans range(2, 11, 2).",
        }

    return {
        "valid": False,
        "syntax_ok": True,
        "uses_for_loop": True,
        "uses_range": True,
        "predicted_output": predicted_output,
        "expected_output": EXPECTED_OUTPUT,
        "score": 55,
        "range_understanding": f"Sortie produite : {predicted_output}.",
        "feedback": f"Votre programme affiche {predicted_output}, alors que la sortie attendue est {EXPECTED_OUTPUT}. Vérifiez le départ, la borne exclue et le pas.",
    }
