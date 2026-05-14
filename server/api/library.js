const toArray = value => (Array.isArray(value) ? value : [])

const sortByName = items => {
  return [...items].sort((left, right) => {
    return String(left.name || '').localeCompare(String(right.name || ''))
  })
}

const sortGraphs = graphs => {
  return [...graphs].sort((left, right) => {
    const leftDate = new Date(left.updatedAt || 0).getTime()
    const rightDate = new Date(right.updatedAt || 0).getTime()

    if (leftDate !== rightDate) {
      return rightDate - leftDate
    }

    return String(left.graphId || '').localeCompare(String(right.graphId || ''))
  })
}

const buildDisplayTitle = graph => {
  if (graph.title) return graph.title
  const graphType = graph.graphType || 'Custom'
  return `Untitled ${graphType} graph`
}

const serializeDataset = dataset => ({
  id: dataset.id,
  name: dataset.name,
  awsId: dataset.awsId,
  graphCount: toArray(dataset.graphs).length
})

const serializeGraph = graph => ({
  id: graph.id,
  graphId: graph.graphId,
  title: graph.title,
  displayTitle: buildDisplayTitle(graph),
  graphType: graph.graphType,
  datasetId: graph.datasetId,
  updatedAt: graph.updatedAt,
  thumbnail: graph.thumbnail
})

const buildUserLibraryResponse = user => {
  const datasets = sortByName(toArray(user.datasets)).map(serializeDataset)
  const graphs = sortGraphs(toArray(user.graphs)).map(serializeGraph)

  return {
    user: {
      id: user.id,
      email: user.email
    },
    summary: {
      datasetCount: datasets.length,
      graphCount: graphs.length
    },
    datasets,
    graphs
  }
}

module.exports = {
  buildUserLibraryResponse
}
