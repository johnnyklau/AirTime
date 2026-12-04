const { withXcodeProjectBeta } = require('@bacons/apple-targets/build/with-bacons-xcode');
// The copy of @bacons/xcode that apple-targets uses, so its classes match the project's objects.
const {
  PBXBuildFile,
  XCLocalSwiftPackageReference,
  XCSwiftPackageProductDependency,
} = require(
  require.resolve('@bacons/xcode', {
    paths: [require.resolve('@bacons/apple-targets/package.json')],
  }),
);

/**
 * Links products of a local Swift package into apple-targets targets. List it before
 * `@bacons/apple-targets` in app.json, so it runs after the targets exist. Never list the app
 * target: the app already links the package through the Expo module's pod, and linking it twice
 * fails with duplicate symbols.
 *
 * @param {{ targets: string[], relativePath: string, products: string[] }} options
 *   `relativePath` is relative to `ios/`, where the Xcode project lives.
 */
module.exports = function withLocalSwiftPackage(config, { targets, relativePath, products }) {
  return withXcodeProjectBeta(config, (config) => {
    const project = config.modResults;
    const root = project.rootObject;
    let reference = (root.props.packageReferences ?? []).find(
      (ref) => XCLocalSwiftPackageReference.is(ref) && ref.props.relativePath === relativePath,
    );
    if (!reference) {
      reference = XCLocalSwiftPackageReference.create(project, { relativePath });
      root.props.packageReferences = [...(root.props.packageReferences ?? []), reference];
    }
    for (const name of targets) {
      const target = root.props.targets.find((t) => t.props.name === name);
      if (!target) throw new Error(`withLocalSwiftPackage: no Xcode target named ${name}`);
      for (const productName of products) {
        const dependencies = target.props.packageProductDependencies ?? [];
        if (dependencies.some((dep) => dep.props.productName === productName)) continue;
        const product = XCSwiftPackageProductDependency.create(project, {
          package: reference,
          productName,
        });
        target.props.packageProductDependencies = [...dependencies, product];
        target
          .getFrameworksBuildPhase()
          .props.files.push(PBXBuildFile.create(project, { productRef: product }));
      }
    }
    return config;
  });
};
