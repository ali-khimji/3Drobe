import numpy as np

# Compatibility aliases for older libs like chumpy
if not hasattr(np, "bool"):
    np.bool = np.bool_
if not hasattr(np, "object"):
    np.object = np.object_
if not hasattr(np, "str"):
    np.str = np.str_
if not hasattr(np, "int"):
    np.int = int
if not hasattr(np, "float"):
    np.float = float
if not hasattr(np, "complex"):
    np.complex = complex
if not hasattr(np, "unicode"):
    np.unicode = str
