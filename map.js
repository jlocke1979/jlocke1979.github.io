var map = L.map('map', {zoomControl: false}).setView([40.11, -89.3985], 6); //initialized map
var menu = $('#variables');
var leg = $('#legends');

// initialized basemap and add it
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  zoomControl: false,
  maxZoom: 14,
  minZoom: 6,
  scrollwheel: false,
  legends: true,
  infoControl: false,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}).addTo(map);

// add zoom controls
L.control.zoom({
  position:'topright'
}).addTo(map);

// global variables for map code
var geojsonProperties = [];//array of property names
var categories = ["Select a Category", "Student Data", "Teacher & Classroom Stat", "District Funding Source", "District Expenditure: General Data", "District Expenditure: Detailed Data", "Other Finance Details"];
var details = ["Select a Category From Above"];
var ranges = {};
var DEFAULT_PROPERTY = "OEPP_2016";
var DEFAULT_CATEGORY = "Other Finance Details";
var selectedProperty = DEFAULT_PROPERTY;

function legendEntry(holder, index) {
  if (!holder) return null;
  return holder[index] || holder[String(index)] || null;
}

function measureKind(property, holder) {
  var entry = legendEntry(holder, 0) || {};
  var units = entry.display_units || "";
  var sample = String(entry.display_value || "");
  if (property === "ACT_Comp_2016") return "score";
  if (units === "$" || sample.charAt(0) === "$" || property === "OEPP_2016" || property === "IEPP_2016" || property === "EAV_Per_Pupil_2016" || property.indexOf("Salary") !== -1) {
    return "dollars";
  }
  if (units === "kids" || units === "pupils" || property === "Ave_Teacher_Exp_2016" || property.indexOf("Class_Size") !== -1 || property.indexOf("Pupil_Teacher_Ratio") !== -1) {
    return "number";
  }
  return "percent";
}

function formatMeasure(property, value, holder) {
  var number = Number(value);
  if (value === null || value === undefined || value === "" || isNaN(number)) return "Not reported";
  var kind = measureKind(property, holder);
  if (kind === "dollars") return "$" + Math.round(number).toLocaleString("en-US");
  if (kind === "score") return number.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  if (kind === "number") return number.toLocaleString("en-US", { maximumFractionDigits: 1 });
  return number.toLocaleString("en-US", { maximumFractionDigits: 1 }) + "%";
}

function formatLegendValue(property, value, holder) {
  var number = Number(value);
  if (isNaN(number)) return "";
  var kind = measureKind(property, holder);
  if (kind === "dollars") {
    if (Math.abs(number) >= 1000) return "$" + (number / 1000).toFixed(1) + "k";
    return "$" + Math.round(number);
  }
  if (kind === "percent") return Math.round(number) + "%";
  return number.toFixed(1);
}

function measureLabel(property) {
  if (property === "OEPP_2016") return "Operating expenditure per pupil, 2015\u20132016";
  return property.replace(/_/g, " ");
}

function isMissingValue(value) {
  return value === null || value === undefined || value === "" || isNaN(Number(value));
}

function hideMissing(layer, property) {
  if (!layer || !layer.eachLayer) return;
  layer.eachLayer(function (featureLayer) {
    var feature = featureLayer.feature;
    var value = feature && feature.properties ? feature.properties[property] : null;
    if (isMissingValue(value)) featureLayer.setStyle({ fillOpacity: 0 });
  });
}

function appendDetailOptions(menu, fields) {
  menu.empty();
  $.each(fields, function (index, value) {
    var field = $.trim(value);
    var option = $("<option></option>").text(field === "OEPP_2016" ? measureLabel(field) : field.replace(/_/g, " "));
    if (field === "OEPP_2016") option.attr("value", field);
    menu.append(option);
  });
}

function popupHtml(property, feature, holder) {
  return '<p class="popup-title"><b>District Name: </b>' + feature.properties.NAME + '</p><br><b>' + measureLabel(property) + ': </b>' + formatMeasure(property, feature.properties[property], holder);
}

function legendMarkup(property, limits, colors, holder) {
  var labels = [];
  limits.forEach(function (limit, index) {
    if (!colors[index]) return;
    labels.push('<li style="background-color: ' + colors[index] + '"><div class=" legend-stop legend-stop' + index + '">' + formatLegendValue(property, limit, holder) + '</div></li>');
  });
  var low = formatLegendValue(property, limits[0], holder);
  var high = formatLegendValue(property, limits[limits.length - 1], holder);
  return '<div class="labels"><div class="min">' + measureLabel(property) + " · " + low + " to " + high + "</div></div><ul>" + labels.join("") + "</ul>";
}

function showDefaultMeasureInMenu() {
  $.getJSON("data/data_v1.json", function (data) {
    $category.val(DEFAULT_CATEGORY);
    appendDetailOptions($("#detail-choice"), data.financeDetails2016.split(","));
    $("#detail-choice").val(DEFAULT_PROPERTY);
    selectedProperty = DEFAULT_PROPERTY;
  });
}
var unifiedMap;
var secondaryMap;
var elementaryMap;
var unifiedLegend;
var secondaryLegend;
var elementaryLegend;
var layerToggle;
var currentYear;

//Create UI for menu
//add options to menu

//field two: categories
var $category = $('#category-choice');
  //.appendTo($('#variables'));

//field three: details
var $detail = $('#detail-choice')
  //.appendTo($('#variables'))
  .on('change', function() {
    setVariable($(this).val());
    updateMap(selectedProperty);//map updates when a detail is changed
});

//set initial categories
for (var i = 0; i < categories.length; i++) {
$('<option></option>')
  .text(categories[i])
  .attr('value', categories[i])
  .appendTo($category);
}
//set initial details
for (var i = 0; i < details.length; i++) {
$('<option></option>')
  .text(details[i])
  .attr('value', details[i])
  .appendTo($detail);
}

//When date is selected update category fields
//handles when a category is selected
$("#category-choice").change(function() {
  var dropdownCategory = $(this);

  $.getJSON("data/data_v1.json", function(data) {
    var value = dropdownCategory.val();
    var vals = [];

    switch (value) {
      case 'Student Data':
        vals = data.studentData2016.split(",");
      break;
      case 'Teacher & Classroom Stat':
        vals = data.teacherClassroomStat2016.split(",");
      break;
      case 'District Funding Source':
        vals = data.districtFundingSource2016.split(",");
      break;
      case 'District Expenditure: General Data':
        vals = data.districtExpenditureGeneral2016.split(",");
      break;
      case 'District Expenditure: Detailed Data':
        vals = data.districtExpenditureDetail2016.split(",");
      break;
      case 'Other Finance Details':
        vals = data.financeDetails2016.split(",");
      break;
      case 'Select a Category':
        vals = ['Select a Category From Above'];
      break;
      }

    //updates detailed feild based off of category and year
    appendDetailOptions($("#detail-choice"), vals);
  });
});


// function that gets & sets a variable to whatever the user selects
function setVariable(name) {
  selectedProperty = name.indexOf(" ") === -1 ? name : name.replace(/ /g, "_");
  return selectedProperty;
}

// removes current goejson layer, and add new one with updated info
function updateMap(selectedProperty) {
  // remove old geojson layers
  unifiedMap.clearLayers();
  elementaryMap.clearLayers();
  secondaryMap.clearLayers();

  //remove layer toggle controller
  map.removeControl(layerToggle);
  // removes old legends
  map.removeControl(unifiedLegend);

  preloaderOn();//turn on preloader when new field selected

  // add new maps, legends, and toggle control to the map
  $.when(
    $.getJSON('data/newData/2017_secondary.geojson'),
    $.getJSON('data/newData/2017_unified.geojson'),
    $.getJSON('data/newData/2017_elementary.geojson')
  ).done(function (secondaryGeojson, unifiedGeojson, elementaryGeojson) {
    preloaderOff();//turn off preloader when data is done loading
    var secondaryLayer = secondaryGeojson[0];
    var unifiedLayer = unifiedGeojson[0];
    var elementaryLayer = elementaryGeojson[0];

    var propertyHolder = unifiedGeojson[0].legends[selectedProperty];

    // Unified Layer, and the legend
    unifiedMap = L.choropleth(unifiedLayer, {
      valueProperty: selectedProperty,
      scale: [propertyHolder[0].color, propertyHolder[1].color, propertyHolder[2].color, propertyHolder[3].color, propertyHolder[4].color, propertyHolder[5].color, propertyHolder[6].color, propertyHolder[7].color, propertyHolder[8].color,propertyHolder[9].color],
      steps: 10,
      mode: 'q', // q for quantile, e for equidistant, k for k-means
      style: {
        color: '#F3F2F4',
        weight: 1,
        fillOpacity: 1
      },
      onEachFeature: function (feature, layer) {
        layer.bindPopup(popupHtml(selectedProperty, feature, propertyHolder));
      }
    }).addTo(map);
    hideMissing(unifiedMap, selectedProperty);

    unifiedLegend = L.control({ position: 'bottomleft' });
    unifiedLegend.onAdd = function (unifiedLayer, map) {
      var div = L.DomUtil.create('div', 'info legend');
      var limits = unifiedMap.options.limits;
      var colors = unifiedMap.options.colors;
      var labels = [];

      div.innerHTML = legendMarkup(selectedProperty, limits, colors, propertyHolder);
      return div;
    }
    unifiedLegend.addTo(map);

    // add secondary map

    if(secondaryGeojson[0].features[1].properties[selectedProperty]) {
    secondaryMap = L.choropleth(secondaryLayer, {
      valueProperty: selectedProperty,
      colors: [propertyHolder[0].color, propertyHolder[1].color, propertyHolder[2].color, propertyHolder[3].color, propertyHolder[4].color, propertyHolder[5].color, propertyHolder[6].color, propertyHolder[7].color, propertyHolder[8].color],
      steps: 9,
      mode: 'q', // q for quantile, e for equidistant, k for k-means
      style: {
        color: '#F4F2F3',
        weight: 1,
        fillOpacity: 1
      },
      onEachFeature: function (feature, layer) {
        layer.bindPopup(popupHtml(selectedProperty, feature, propertyHolder));
      }
    }).addTo(map);
    hideMissing(secondaryMap, selectedProperty);
  } else {
  console.log('sec does not exist here');
  }

    // Elementary Layer
    // add a condition incase properties does not exist for specific feild
    if(elementaryGeojson[0].features[0].properties[selectedProperty]) {
      elementaryMap = L.choropleth(elementaryLayer, {
        valueProperty: selectedProperty,
        colors: [propertyHolder[0].color, propertyHolder[1].color, propertyHolder[2].color, propertyHolder[3].color, propertyHolder[4].color, propertyHolder[5].color, propertyHolder[6].color, propertyHolder[7].color, propertyHolder[8].color],
        steps: 9,
        mode: 'q', // q for quantile, e for equidistant, k for k-means
        style: {
          color: '#F3F2F4',
          weight: 1,
          fillOpacity: 1
        },
        onEachFeature: function (feature, layer) {
          layer.bindPopup(popupHtml(selectedProperty, feature, propertyHolder));
        }
      }).addTo(map);
      hideMissing(elementaryMap, selectedProperty);
    } else {
    console.log('ele does not exist here');
    }

    var uniLegendHTML = unifiedLegend.getContainer();//temp var for legend

    var legendContainer = document.getElementById('legends');

    // add legends to menu container
    function setParent(el, newParent) {
      newParent.appendChild(el);
    }

    setParent(uniLegendHTML, legendContainer);//add parent to menu

    // craete overlay variables
    var overlayMaps = {
      "Elementary Education": elementaryMap,
      "Secondary Education": secondaryMap,
      "Unified Education": unifiedMap
    };

    //adding layer controls
    layerToggle = L.control.layers(null, overlayMaps, {collapsed:false}).addTo(map);

    //code to keep toggle layers expanded
    $(".leaflet-control-layers").mouseenter(function(){
      layerToggle.expand(this);
    });

    $( ".leaflet-control-layers" ).mouseleave(function() {
      layerToggle.expand(this);
    });

    window.onclick = myFunction;

    function myFunction() {
      layerToggle.expand(this);
    }

    var layerToggleHTML = layerToggle.getContainer();
    var toggleContainer = document.getElementById('toggle');

    setParent(layerToggleHTML, toggleContainer);
  });
  // end update function
}

// add geojson layers to map and add style to them at start
$.when(
  $.getJSON('data/newData/2017_secondary.geojson'),
  $.getJSON('data/newData/2017_unified.geojson'),
  $.getJSON('data/newData/2017_elementary.geojson')
).done(function (secondaryGeojson, unifiedGeojson, elementaryGeojson) {
  var unifiedLayer = unifiedGeojson[0];
  var secondaryLayer = secondaryGeojson[0];
  var elementaryLayer = elementaryGeojson[0];

  var propertyHolder = unifiedGeojson[0].legends[DEFAULT_PROPERTY];

  // Unified Layer, and the legend
  unifiedMap = L.choropleth(unifiedLayer, {
    valueProperty: DEFAULT_PROPERTY,
    colors: [propertyHolder[0].color, propertyHolder[1].color, propertyHolder[2].color, propertyHolder[3].color, propertyHolder[4].color, propertyHolder[5].color, propertyHolder[6].color, propertyHolder[7].color, propertyHolder[8].color, propertyHolder[9].color],
    steps: 10,
    mode: 'q', // q for quantile, e for equidistant, k for k-means
    style: {
      color: '#F3F2F4',
      weight: 1,
      fillOpacity: 1
    },
    onEachFeature: function (feature, layer) {
      layer.bindPopup(popupHtml(DEFAULT_PROPERTY, feature, propertyHolder));
    }
  }).addTo(map);
  hideMissing(unifiedMap, DEFAULT_PROPERTY);

  unifiedLegend = L.control({ position: 'bottomleft' });
  unifiedLegend.onAdd = function (map) {
    var div = L.DomUtil.create('div', 'info legend');
    var limits = unifiedMap.options.limits;
    var colors = unifiedMap.options.colors;
    var labels = [];

    div.innerHTML = legendMarkup(DEFAULT_PROPERTY, limits, colors, propertyHolder);
    return div;
  }
  unifiedLegend.addTo(map);

  // Secondary Layer and Legend
  secondaryMap = L.choropleth(secondaryLayer, {
    valueProperty: DEFAULT_PROPERTY,
    colors: [propertyHolder[0].color, propertyHolder[1].color, propertyHolder[2].color, propertyHolder[3].color, propertyHolder[4].color, propertyHolder[5].color, propertyHolder[6].color, propertyHolder[7].color, propertyHolder[8].color,propertyHolder[9].color],
    steps: 10,
    mode: 'q', // q for quantile, e for equidistant, k for k-means
    style: {
      color: '#F4F2F3',
      weight: 1,
      fillOpacity: 1
    },
    onEachFeature: function (feature, layer) {
      layer.bindPopup(popupHtml(DEFAULT_PROPERTY, feature, propertyHolder));
    }
  }).addTo(map);
  hideMissing(secondaryMap, DEFAULT_PROPERTY);

  // Elementary Layer
  elementaryMap = L.choropleth(elementaryLayer, {
    valueProperty: DEFAULT_PROPERTY,
    colors: [propertyHolder[0].color, propertyHolder[1].color, propertyHolder[2].color, propertyHolder[3].color, propertyHolder[4].color, propertyHolder[5].color, propertyHolder[6].color, propertyHolder[7].color, propertyHolder[8].color, propertyHolder[9].color],
    steps: 10,
    mode: 'q', // q for quantile, e for equidistant, k for k-means
    style: {
      color: '#F3F2F4',
      weight: 1,
      fillOpacity: 1
    },
    onEachFeature: function (feature, layer) {
      layer.bindPopup(popupHtml(DEFAULT_PROPERTY, feature, propertyHolder));
    }
  }).addTo(map);
  hideMissing(elementaryMap, DEFAULT_PROPERTY);

  var uniLegendHTML = unifiedLegend.getContainer();

  var legendContainer = document.getElementById('legends');

  // add legends to menu container
  function setParent(el, newParent) {
    newParent.appendChild(el);
  }

  setParent(uniLegendHTML, legendContainer);

  // creating overlay variable
  var overlayMaps = {
    "Elementary Education": elementaryMap,
    "Secondary Education": secondaryMap,
    "Unified Education": unifiedMap
  };

  //adding layer controls
  layerToggle = L.control.layers(null, overlayMaps, {collapsed:false}).addTo(map);

  //code to keep toggle layers expanded
  $(".leaflet-control-layers").mouseenter(function(){
    layerToggle.expand(this);
  });

  $( ".leaflet-control-layers" ).mouseleave(function() {
    layerToggle.expand(this);
  });

  window.onclick = myFunction;

  function myFunction() {
    layerToggle.expand(this);
  }

  var layerToggleHTML = layerToggle.getContainer();
  var toggleContainer = document.getElementById('toggle');

  setParent(layerToggleHTML, toggleContainer);
  showDefaultMeasureInMenu();

//end code
preloaderOff();
});

// Global Functions
var preloaderOff = function() {
  var preloader = document.getElementById("preloader");
  preloader.style.opacity = "0";
  preloader.setAttribute("aria-busy", "false");
}
var preloaderOn = function() {
  var preloader = document.getElementById("preloader");
  preloader.style.opacity = ".87";
  preloader.setAttribute("aria-busy", "true");
}
