const createHttpError = (status, message) => {
  const err = new Error(message)
  err.status = status
  return err
}

const requireUser = (
  user,
  message = 'You must be logged in to access this resource'
) => {
  if (!user) {
    throw createHttpError(401, message)
  }

  return user
}

const ownerIdFor = resource => {
  if (!resource) return null
  if (resource.userId !== undefined && resource.userId !== null) return resource.userId
  return resource.id
}

const requireOwnership = (resource, user, resourceName = 'resource') => {
  requireUser(user)

  if (!resource) {
    throw createHttpError(404, `${resourceName} not found`)
  }

  if (ownerIdFor(resource) !== user.id) {
    throw createHttpError(
      403,
      `You do not have permission to access this ${resourceName}`
    )
  }

  return resource
}

const resolveRequestedUserId = req => {
  const requestedUserId = Number(req.params.userId)
  const user = requireUser(req.user, 'You must login to effect datasets')

  if (user.id !== requestedUserId) {
    throw createHttpError(403, "You don't have permission to view this data")
  }

  return requestedUserId
}

module.exports = {
  createHttpError,
  requireUser,
  requireOwnership,
  resolveRequestedUserId
}
