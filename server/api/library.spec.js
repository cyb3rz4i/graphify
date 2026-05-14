const {expect} = require('chai')
const {buildUserLibraryResponse} = require('./library')

describe('user library payload helper', () => {
  it('sorts datasets and graphs into a stable payload with summary counts', () => {
    const user = {
      id: 9,
      email: 'owner@example.com',
      datasets: [
        {id: 2, name: 'Zoo', awsId: 'z-2'},
        {id: 1, name: 'Animals', awsId: 'a-1'}
      ],
      graphs: [
        {
          id: 7,
          graphId: 'g-2',
          title: 'Revenue',
          graphType: 'Bar',
          datasetId: 2,
          updatedAt: '2026-04-09T10:00:00.000Z'
        },
        {
          id: 3,
          graphId: 'g-1',
          title: '',
          graphType: 'Line',
          datasetId: 1,
          updatedAt: '2026-04-10T10:00:00.000Z'
        }
      ]
    }

    const payload = buildUserLibraryResponse(user)

    expect(payload.user).to.deep.equal({id: 9, email: 'owner@example.com'})
    expect(payload.summary).to.deep.equal({datasetCount: 2, graphCount: 2})
    expect(payload.datasets.map(dataset => dataset.name)).to.deep.equal([
      'Animals',
      'Zoo'
    ])
    expect(payload.graphs.map(graph => graph.graphId)).to.deep.equal(['g-1', 'g-2'])
    expect(payload.graphs[0].displayTitle).to.equal('Untitled Line graph')
    expect(payload.graphs[1].displayTitle).to.equal('Revenue')
  })

  it('handles missing arrays by returning empty collections', () => {
    const payload = buildUserLibraryResponse({id: 4, email: 'empty@example.com'})

    expect(payload.summary).to.deep.equal({datasetCount: 0, graphCount: 0})
    expect(payload.datasets).to.deep.equal([])
    expect(payload.graphs).to.deep.equal([])
  })
})
