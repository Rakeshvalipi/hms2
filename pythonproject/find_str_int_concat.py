import ast
import json
import pathlib
root = pathlib.Path('.').resolve()
errors = []

def is_string_expr(node):
    if isinstance(node, ast.Constant):
        return isinstance(node.value, str)
    if isinstance(node, ast.JoinedStr):
        return True
    if isinstance(node, ast.BinOp):
        if isinstance(node.op, ast.Add):
            return is_string_expr(node.left) and is_string_expr(node.right)
        if isinstance(node.op, ast.Mult):
            if isinstance(node.left, ast.Constant) and isinstance(node.left.value, str) and isinstance(node.right, ast.Constant) and isinstance(node.right.value, int):
                return True
            if isinstance(node.right, ast.Constant) and isinstance(node.right.value, str) and isinstance(node.left, ast.Constant) and isinstance(node.left.value, int):
                return True
    if isinstance(node, ast.Call):
        if isinstance(node.func, ast.Name) and node.func.id == 'str' and len(node.args) == 1:
            return True
        if isinstance(node.func, ast.Attribute) and isinstance(node.func.value, ast.Constant) and isinstance(node.func.value.value, str):
            return True
    return False

for path in sorted(root.rglob('*.py')):
    if path.name == 'find_str_int_concat.py' or '.venv' in path.parts:
        continue
    source = path.read_text(encoding='utf-8')
    try:
        tree = ast.parse(source, filename=str(path))
    except SyntaxError:
        continue
    class Visitor(ast.NodeVisitor):
        def visit_BinOp(self, node):
            if isinstance(node.op, ast.Add):
                left = node.left
                right = node.right
                if isinstance(left, ast.Constant) and isinstance(left.value, str) and not is_string_expr(right):
                    errors.append((str(path), node.lineno, ast.get_source_segment(source, node).strip()))
                elif isinstance(right, ast.Constant) and isinstance(right.value, str) and not is_string_expr(left):
                    errors.append((str(path), node.lineno, ast.get_source_segment(source, node).strip()))
            self.generic_visit(node)
    Visitor().visit(tree)
with open(root / 'find_str_int_concat_results.json', 'w', encoding='utf-8') as f:
    json.dump(sorted(errors), f, ensure_ascii=False, indent=2)
print('WROTE', root / 'find_str_int_concat_results.json')
