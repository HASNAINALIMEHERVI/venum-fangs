import diagram from '../assets/hoodie-measurements.png';
import './ProductSizeGuide.css';

const measurements = [
  ['S', 21.5, 25, 7, 22],
  ['M', 24, 26.5, 7, 23.5],
  ['L', 26, 27.5, 7, 24],
];

export default function ProductSizeGuide({ product }) {
  const hoodie = [product.category, product.subCategory].some(value =>
    typeof value === 'string' && /^hoodies?$/i.test(value.trim())
  );
  if (!hoodie) {
    return (
      <>
        {product.sizeGuideImage?.trim() && (
          <img src={product.sizeGuideImage.trim()} loading="lazy" decoding="async"
            alt="Garment diagram showing how to measure chest width, front length, shoulder and sleeve length"
            style={{ display: 'block', maxWidth: '100%', height: 'auto', marginBottom: '1rem' }}
          />
        )}
        <p style={{ whiteSpace: 'pre-wrap' }}>
          {product.sizeGuide?.trim() || 'Measurements are unavailable for this product.'}
        </p>
      </>
    );
  }

  return (
    <div className="bl-hoodie-guide">
      <div className="bl-hoodie-guide__layout">
        <div>
          <table>
            <caption>Hoodie measurements (inches)</caption>
            <thead>
              <tr>{['Size', 'Chest', 'Length', 'Shoulder', 'Sleeve'].map(label =>
                <th key={label} scope="col">{label}</th>
              )}</tr>
            </thead>
            <tbody>
              {measurements.map(([size, ...values]) => (
                <tr key={size}>
                  <th scope="row">{size}</th>
                  {values.map((value, column) => <td key={column}>{value}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          <p>Measured by hand with the hoodie laid flat. Chest is measured from pit to pit. Double it for the full chest measurement.</p>
          <p>Measure length from shoulder to hem and sleeve from shoulder to cuff.</p>
        </div>
        <img src={diagram} width="704" height="720" alt="Hoodie diagram showing chest width, front length, shoulder and sleeve measurement lines" />
      </div>
    </div>
  );
}
