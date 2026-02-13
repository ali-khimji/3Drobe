from __future__ import annotations

from dataclasses import dataclass, asdict
from typing import Any, Dict


@dataclass
class MeshMeasurementsSchema:
    height_mm: float
    chest_circumference_mm: float
    waist_circumference_mm: float
    hips_circumference_mm: float

    def to_dict(self) -> Dict[str, Any]:
        d = asdict(self)
        d.update(
            {
                "height_cm": self.height_mm / 10.0,
                "chest_circumference_cm": self.chest_circumference_mm / 10.0,
                "waist_circumference_cm": self.waist_circumference_mm / 10.0,
                "hips_circumference_cm": self.hips_circumference_mm / 10.0,
            }
        )
        return d
