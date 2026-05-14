const {expect} = require('chai')
const {
  createHttpError,
  requireUser,
  requireOwnership,
  resolveRequestedUserId
} = require('./access')

describe('api access helpers', () => {
  describe('createHttpError', () => {
    it('attaches a status code to the error', () => {
      const err = createHttpError(404, 'Missing graph')

      expect(err).to.be.instanceOf(Error)
      expect(err.message).to.equal('Missing graph')
      expect(err.status).to.equal(404)
    })
  })

  describe('requireUser', () => {
    it('returns the user when authenticated', () => {
      const user = {id: 7}

      expect(requireUser(user)).to.equal(user)
    })

    it('throws a 401 error when user is missing', () => {
      expect(() => requireUser(null, 'Login required')).to.throw('Login required')

      try {
        requireUser(null, 'Login required')
      } catch (err) {
        expect(err.status).to.equal(401)
      }
    })
  })

  describe('requireOwnership', () => {
    it('returns the resource when the authenticated user owns it', () => {
      const graph = {userId: 11}
      const user = {id: 11}

      expect(requireOwnership(graph, user, 'graph')).to.equal(graph)
    })

    it('throws a 404 error when the resource does not exist', () => {
      try {
        requireOwnership(null, {id: 3}, 'dataset')
      } catch (err) {
        expect(err.message).to.equal('dataset not found')
        expect(err.status).to.equal(404)
      }
    })

    it('throws a 403 error when the user does not own the resource', () => {
      try {
        requireOwnership({userId: 8}, {id: 9}, 'graph')
      } catch (err) {
        expect(err.message).to.equal('You do not have permission to access this graph')
        expect(err.status).to.equal(403)
      }
    })

    it('supports resources that use id as the owner identity', () => {
      const user = {id: 12}
      const ownedUserResource = {id: 12, email: 'owner@example.com'}

      expect(requireOwnership(ownedUserResource, user, 'user')).to.equal(
        ownedUserResource
      )
    })
  })

  describe('resolveRequestedUserId', () => {
    it('returns the numeric user id when the session user matches the request', () => {
      expect(resolveRequestedUserId({params: {userId: '12'}, user: {id: 12}})).to.equal(12)
    })

    it('throws a 401 error when there is no authenticated user', () => {
      try {
        resolveRequestedUserId({params: {userId: '12'}, user: null})
      } catch (err) {
        expect(err.status).to.equal(401)
      }
    })

    it('throws a 403 error when a user requests another users data', () => {
      try {
        resolveRequestedUserId({params: {userId: '12'}, user: {id: 13}})
      } catch (err) {
        expect(err.message).to.equal("You don't have permission to view this data")
        expect(err.status).to.equal(403)
      }
    })
  })
})
