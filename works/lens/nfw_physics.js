/*
 * Unit-explicit JavaScript port of:
 *   src/lensing_physics.py
 *   src/lensing_arcsec_adapter.py
 *
 * The spherical NFW radial profile is physical.  The optional axis-ratio
 * transform is the same documented teaching approximation as the original
 * simulator; it is not presented as a fully self-consistent triaxial NFW.
 * All angular inputs and outputs are in arcseconds.
 */
(function (global) {
  'use strict';

  const H0 = 67.4;
  const OMEGA_M = 0.315;
  const OMEGA_L = 1 - OMEGA_M;
  const C_KM_S = 299792.458;
  const G_MPC_KM2_S2_MSUN = 4.30091e-9;
  const ARCSEC_PER_RADIAN = 206264.80624709636;
  const LENS_REDSHIFT = 0.30;
  const SOURCE_REDSHIFT = 3.00;
  const BASE_M200_MSUN = 3.0e14;
  const CONCENTRATION = 7.0;
  const IMAGE_PLANE_HALF_ARCSEC = 26.0;
  const snapshotCache = new Map();

  function comovingIntegral(redshift) {
    const intervals = 4096;
    const step = redshift / intervals;
    let sum = 0;
    for (let index = 0; index <= intervals; index += 1) {
      const z = index * step;
      const inverseExpansion = 1 / Math.sqrt(OMEGA_M * (1 + z) ** 3 + OMEGA_L);
      const weight = index === 0 || index === intervals ? 1 : index % 2 === 0 ? 2 : 4;
      sum += weight * inverseExpansion;
    }
    return sum * step / 3;
  }

  const dcLens = C_KM_S / H0 * comovingIntegral(LENS_REDSHIFT);
  const dcSource = C_KM_S / H0 * comovingIntegral(SOURCE_REDSHIFT);
  const dl = dcLens / (1 + LENS_REDSHIFT);
  const ds = dcSource / (1 + SOURCE_REDSHIFT);
  const dls = (dcSource - dcLens) / (1 + SOURCE_REDSHIFT);
  const expansion = Math.sqrt(OMEGA_M * (1 + LENS_REDSHIFT) ** 3 + OMEGA_L);
  const criticalDensity = 3 * (H0 * expansion) ** 2 / (8 * Math.PI * G_MPC_KM2_S2_MSUN);
  const criticalSurfaceDensity = C_KM_S ** 2 / (4 * Math.PI * G_MPC_KM2_S2_MSUN) * ds / (dl * dls);

  function scales(massScale) {
    const safeScale = Math.max(0.50, Math.min(1.60, Number(massScale)));
    const mass = BASE_M200_MSUN * safeScale;
    const r200 = (3 * mass / (4 * Math.PI * 200 * criticalDensity)) ** (1 / 3);
    const scaleRadius = r200 / CONCENTRATION;
    const deltaC = 200 / 3 * CONCENTRATION ** 3 /
      (Math.log(1 + CONCENTRATION) - CONCENTRATION / (1 + CONCENTRATION));
    const scaleDensity = deltaC * criticalDensity;
    const kappaS = scaleDensity * scaleRadius / criticalSurfaceDensity;
    const thetaSArcsec = scaleRadius / dl * ARCSEC_PER_RADIAN;
    return {
      lensDistanceMpc: dl,
      sourceDistanceMpc: ds,
      lensSourceDistanceMpc: dls,
      criticalDensityMSunPerMpc3: criticalDensity,
      r200Mpc: r200,
      scaleRadiusMpc: scaleRadius,
      scaleDensityMSunPerMpc3: scaleDensity,
      criticalSurfaceDensityMSunPerMpc2: criticalSurfaceDensity,
      kappaS,
      thetaSArcsec,
      m200MSun: mass
    };
  }

  function auxiliaryF(x) {
    if (!(x > 0)) return Infinity;
    if (Math.abs(x - 1) < 1e-10) return 1;
    if (x < 1) return Math.acosh(1 / x) / Math.sqrt(1 - x * x);
    return Math.acos(1 / x) / Math.sqrt(x * x - 1);
  }

  function sphericalDeflectionArcsec(radiusArcsec, lensScales) {
    if (!(radiusArcsec > 1e-10)) return 0;
    const x = radiusArcsec / lensScales.thetaSArcsec;
    const dimensionless = 4 * lensScales.kappaS / x * (Math.log(x / 2) + auxiliaryF(x));
    return Math.max(0, dimensionless * lensScales.thetaSArcsec);
  }

  function deflectionArcsec(thetaX, thetaY, lensScales, axisRatio, positionAngle, gamma1, gamma2) {
    const q = Math.max(0.55, Math.min(1, axisRatio));
    const angle = positionAngle || 0;
    const c = Math.cos(angle), s = Math.sin(angle);
    const rotatedX = c * thetaX + s * thetaY;
    const rotatedY = -s * thetaX + c * thetaY;
    const radius = Math.sqrt(rotatedX * rotatedX + rotatedY * rotatedY / (q * q));
    if (!(radius > 1e-10)) return { x: 0, y: 0 };
    const ratio = sphericalDeflectionArcsec(radius, lensScales) / radius;
    const alignedX = ratio * rotatedX;
    const alignedY = ratio * rotatedY / (q * q);
    const massX = c * alignedX - s * alignedY;
    const massY = s * alignedX + c * alignedY;
    const g1 = gamma1 || 0, g2 = gamma2 || 0;
    return {
      x: massX + g1 * thetaX + g2 * thetaY,
      y: massY + g2 * thetaX - g1 * thetaY
    };
  }

  function einsteinRadiusArcsec(lensScales) {
    const lowerLimit = 1e-4;
    const upperLimit = IMAGE_PLANE_HALF_ARCSEC;
    const samples = 640;
    let previousRadius = lowerLimit;
    let previousValue = sphericalDeflectionArcsec(previousRadius, lensScales) - previousRadius;
    for (let index = 1; index <= samples; index += 1) {
      const radius = lowerLimit + (upperLimit - lowerLimit) * index / samples;
      const value = sphericalDeflectionArcsec(radius, lensScales) - radius;
      if (previousValue * value <= 0) {
        let lower = previousRadius, upper = radius;
        for (let iteration = 0; iteration < 54; iteration += 1) {
          const middle = (lower + upper) / 2;
          const lowerValue = sphericalDeflectionArcsec(lower, lensScales) - lower;
          const middleValue = sphericalDeflectionArcsec(middle, lensScales) - middle;
          if (lowerValue * middleValue <= 0) upper = middle;
          else lower = middle;
        }
        return (lower + upper) / 2;
      }
      previousRadius = radius;
      previousValue = value;
    }
    return 0;
  }

  function snapshot(massScale) {
    const key = Number(massScale).toFixed(5);
    if (!snapshotCache.has(key)) {
      const lensScales = scales(Number(key));
      snapshotCache.set(key, {
        scales: lensScales,
        thetaEArcsec: einsteinRadiusArcsec(lensScales)
      });
    }
    return snapshotCache.get(key);
  }

  global.NFWPhysics = Object.freeze({
    modelName: 'NFW 角秒模型（椭圆化教学近似）',
    lensRedshift: LENS_REDSHIFT,
    sourceRedshift: SOURCE_REDSHIFT,
    baseM200MSun: BASE_M200_MSUN,
    concentration: CONCENTRATION,
    imagePlaneHalfArcsec: IMAGE_PLANE_HALF_ARCSEC,
    scales,
    auxiliaryF,
    sphericalDeflectionArcsec,
    deflectionArcsec,
    einsteinRadiusArcsec,
    snapshot
  });
})(window);
