/** @typedef {{id:string,companyId:string,wellId:string,userId:string,createdAt:number,updatedAt:number,deletedAt:number|null}} WellAssignment */

export function buildAssignment({ id, companyId, wellId, userId, now }) {
  return Object.freeze({ id, companyId, wellId, userId, createdAt: now, updatedAt: now, deletedAt: null })
}
