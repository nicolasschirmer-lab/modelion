// Pure eligibility check; no transfer, no authentication.
export function eligible(e) {
  return !!e && ['tenant','policy','artifact'].every(k => typeof e[k]==='string' && e[k].trim().length>0)
    && e.tenant===e.authorizedTenant && e.policy===e.activePolicy
    && /^[a-f0-9]{64}$/.test(e.artifact) && e.artifact===e.qualifiedArtifact
    && ['contractValid','anonymizationVerified','independentQualification','notRevoked'].every(k=>e[k]===true);
}
